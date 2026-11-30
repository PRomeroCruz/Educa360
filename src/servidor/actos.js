import "server-only";
import { db } from "./firebase";
import { ErrorApi, noEncontrado, prohibido } from "./errores";
import { exigirAccesoClinico } from "./clinico";
import { doc } from "./utilidades";

/** Carga un acto comprobando autoría y relación asistencial. */
export async function actoDelProfesional(s, id, { soloBorrador }) {
  const ref = db.collection("actos").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Ese acto clínico no existe.");
  const acto = doc(snap);
  await exigirAccesoClinico(s, acto.pacienteId);
  if (soloBorrador) {
    if (acto.profesionalId !== s.uid) throw prohibido("Solo quien redacta un borrador puede modificarlo.");
    // El servidor impide modificar un acto firmado, no solo la pantalla (Sprint 8).
    if (acto.estado === "firmado") {
      throw new ErrorApi("CONFLICTO", "Este acto está firmado y no se puede modificar. Para corregirlo, añade una adenda.");
    }
  }
  return { ref, acto };
}
