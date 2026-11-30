import "server-only";
import { db } from "./firebase";
import { ahora } from "./utilidades";

/**
 * Registro de auditoría (Sprint 6). Solo lo escribe el servidor y las reglas
 * impiden modificarlo o borrarlo. Nunca guarda contenido clínico: quién, qué,
 * a qué recurso, cuándo y con qué resultado.
 */
export async function auditar(sesion, e) {
  try {
    await db.collection("auditoria").add({
      fecha: ahora(),
      actorUid: sesion.uid,
      actorNombre: sesion.nombre,
      actorRol: sesion.rol,
      accion: e.accion,
      recurso: e.recurso,
      recursoId: e.recursoId ?? null,
      pacienteId: e.pacienteId ?? null,
      resultado: e.resultado ?? "permitido",
      excepcional: e.excepcional ?? false,
      motivo: e.motivo ?? null,
    });
  } catch (error) {
    // Si la auditoría falla, se registra en el servidor; el fallo no se oculta.
    console.error("[auditoria] No se pudo registrar:", e.accion, error);
    throw error;
  }
}
