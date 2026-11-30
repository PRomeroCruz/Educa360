import { ruta, noEncontrado } from "@/servidor/errores";
import { obtenerSesion } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { codigoEn } from "@/servidor/totp";
import { MODO_DEMO } from "@/lib/demo";

/**
 * SOLO en la demo pública: devuelve el código del segundo factor de la cuenta
 * con la que se acaba de entrar, para que quien la pruebe no necesite instalar
 * una app de códigos. Únicamente para cuentas cargadas por el seed de la demo
 * (`demo: true`); en cualquier otro caso responde 404.
 */
export const GET = ruta(async (req) => {
  if (!MODO_DEMO) throw noEncontrado();
  const s = await obtenerSesion(req);
  const factor = await db.collection("segundo_factor").doc(s.uid).get();
  if (factor.get("demo") !== true || !factor.get("secreto")) throw noEncontrado();
  return {
    codigo: codigoEn(factor.get("secreto"), Date.now()),
    caducaEnSegundos: 30 - (Math.floor(Date.now() / 1000) % 30),
  };
});
