import "server-only";
import { db } from "./firebase";
import { ErrorApi, noEncontrado, prohibido } from "./errores";
import { relacionVigente } from "./clinico";

/** Carga una conversación comprobando que quien pide es una de sus dos partes. */
export async function conversacionDe(s, id) {
  const ref = db.collection("conversaciones").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Esa conversación no existe.");
  const esProfesional = s.rol === "profesional" && snap.get("profesionalId") === s.uid;
  const esPaciente = s.rol === "paciente" && snap.get("pacienteId") === s.pacienteId;
  if (!esProfesional && !esPaciente) throw prohibido("No participas en esta conversación.");
  return { ref, snap, lado: esProfesional ? "profesional" : "paciente" };
}

/** La conversación va ligada a la relación asistencial (Sprint 10). */
export async function exigirRelacionParaMensaje(profesionalId, pacienteId) {
  if (!(await relacionVigente(profesionalId, pacienteId))) {
    throw new ErrorApi("SIN_RELACION", "Solo puedes escribir a profesionales que te atienden (o a pacientes que atiendes).");
  }
}
