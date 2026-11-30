import { ruta } from "@/servidor/errores";
import { obtenerSesion } from "@/servidor/sesion";
import { adminAuth } from "@/servidor/firebase";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { db } from "@/servidor/firebase";
import { Timestamp } from "firebase-admin/firestore";

/** Reenvía el correo de verificación al usuario con sesión (máximo 1 por minuto). */
export const POST = ruta(async (req) => {
  const s = await obtenerSesion(req);
  if (s.emailVerificado) return { ok: true, mensaje: "Tu correo ya está confirmado." };

  const ref = db.collection("usuarios").doc(s.uid);
  const ultimo = (await ref.get()).get("ultimoReenvioEn") as Timestamp | undefined;
  if (ultimo && Date.now() - ultimo.toMillis() < 60_000) {
    return { ok: true, mensaje: "Ya te hemos enviado un correo hace un momento. Espera un minuto antes de pedir otro." };
  }
  await ref.update({ ultimoReenvioEn: Timestamp.now() });
  const enlace = await adminAuth.generateEmailVerificationLink(s.email);
  await enviarCorreo({ para: s.email, ...plantillas.verificarCorreo(enlace) });
  return { ok: true, mensaje: "Te hemos enviado un nuevo correo de confirmación." };
});
