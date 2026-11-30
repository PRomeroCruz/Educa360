import "server-only";
import { createHash } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "@/servidor/firebase";
import { ErrorApi } from "@/servidor/errores";

/**
 * Límite de peticiones para las rutas públicas sensibles (registro, recuperar
 * contraseña, segundo factor). Frena los ataques de fuerza bruta y el envío
 * masivo de correos.
 *
 * Se guarda en Firestore (colección `limites`, que nadie puede leer desde el
 * navegador) para que funcione aunque el servidor tenga varias instancias.
 * La clave se guarda como hash: no queda la IP ni el correo en claro.
 * Cada documento lleva `caduca` para poder borrarlos solos con una política TTL.
 */

/** IP del cliente según la cabecera del proxy (Vercel, Firebase App Hosting...). */
export function ipDe(req) {
  const reenviada = req.headers.get("x-forwarded-for");
  return (reenviada?.split(",")[0] || req.headers.get("x-real-ip") || "local").trim();
}

function textoEspera(ms) {
  const minutos = Math.ceil(ms / 60_000);
  return minutos <= 1 ? "un minuto" : `${minutos} minutos`;
}

/**
 * Cuenta un intento para `clave`. Si se pasa de `max` dentro de la ventana,
 * lanza un error 429 con un mensaje claro para el usuario.
 * @param {string} clave  p. ej. `registro:ip:1.2.3.4`
 * @param {{max: number, ventanaMs: number}} opciones
 */
export async function limitar(clave, { max, ventanaMs }) {
  const id = createHash("sha256").update(clave).digest("hex").slice(0, 40);
  const ref = db.collection("limites").doc(id);
  const ahoraMs = Date.now();

  const esperaMs = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const desde = snap.get("desde")?.toMillis?.() ?? 0;
    const n = snap.get("n") ?? 0;

    if (!snap.exists || ahoraMs - desde >= ventanaMs) {
      tx.set(ref, {
        n: 1,
        desde: Timestamp.fromMillis(ahoraMs),
        caduca: Timestamp.fromMillis(ahoraMs + ventanaMs),
      });
      return 0;
    }
    if (n >= max) return desde + ventanaMs - ahoraMs;
    tx.update(ref, { n: n + 1 });
    return 0;
  });

  if (esperaMs > 0) {
    throw new ErrorApi(
      "DEMASIADAS_PETICIONES",
      `Has hecho demasiados intentos. Espera ${textoEspera(esperaMs)} y vuelve a probar.`,
    );
  }
}

/** Vuelve a poner a cero un contador (p. ej., tras un segundo factor correcto). */
export async function reiniciarLimite(clave) {
  const id = createHash("sha256").update(clave).digest("hex").slice(0, 40);
  await db.collection("limites").doc(id).delete().catch(() => undefined);
}
