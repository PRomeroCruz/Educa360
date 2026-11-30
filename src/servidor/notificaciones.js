import "server-only";
import { db } from "./firebase";
import { ahora } from "./utilidades";

/** Aviso dentro de la app. Igual que el correo: sin contenido clínico. */
export async function notificar(uid, titulo, texto, enlace) {
  if (!uid) return;
  await db.collection("notificaciones").add({
    uid,
    titulo,
    texto,
    enlace: enlace ?? null,
    leida: false,
    creadoEn: ahora(),
  });
}
