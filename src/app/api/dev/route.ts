import { ruta, ErrorApi } from "@/servidor/errores";
import { db, usaEmuladores } from "@/servidor/firebase";
import { serializar } from "@/servidor/utilidades";
import { codigoEn } from "@/servidor/totp";

/**
 * Ayudas SOLO para desarrollo con emuladores: bandeja de correos enviados y
 * códigos de segundo factor actuales de las cuentas de prueba.
 * Fuera de los emuladores responde 404.
 */
export const GET = ruta(async () => {
  if (!usaEmuladores) throw new ErrorApi("NO_ENCONTRADO", "No disponible.");

  const correos = await db.collection("correos").orderBy("enviadoEn", "desc").limit(50).get();
  const factores = await db.collection("segundo_factor").get();
  const usuarios = factores.empty ? [] : await db.getAll(...factores.docs.map((d) => db.collection("usuarios").doc(d.id)));
  const emailDe = new Map(usuarios.map((u) => [u.id, u.get("email") as string]));

  return {
    correos: correos.docs.map((d) => serializar({ id: d.id, ...d.data() })),
    codigos: factores.docs
      .filter((d) => d.get("secreto"))
      .map((d) => ({
        email: emailDe.get(d.id) ?? d.id,
        codigo: codigoEn(d.get("secreto"), Date.now()),
        caducaEnSegundos: 30 - (Math.floor(Date.now() / 1000) % 30),
      }))
      .sort((a, b) => a.email.localeCompare(b.email)),
  };
});
