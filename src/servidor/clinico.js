import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";
import { ErrorApi, noEncontrado } from "./errores";
import { auditar } from "./auditoria";
import { doc } from "./utilidades";

export const idRelacion = (profesionalId, pacienteId) => `${profesionalId}_${pacienteId}`;

/**
 * Relación asistencial (Sprint 8): dato propio, con inicio y fin.
 * Nace al reservar una cita y dura 2 años desde la última cita.
 */
export async function relacionVigente(profesionalId, pacienteId) {
  const snap = await db.collection("relaciones").doc(idRelacion(profesionalId, pacienteId)).get();
  if (!snap.exists) return false;
  const hasta = snap.get("hasta");
  return !hasta || hasta.toMillis() > Date.now();
}

export async function accesoExcepcionalVigente(profesionalId, pacienteId) {
  const q = await db
    .collection("accesos_excepcionales")
    .where("profesionalId", "==", profesionalId)
    .where("pacienteId", "==", pacienteId)
    .where("caducaEn", ">", Timestamp.now())
    .limit(1)
    .get();
  return !q.empty;
}

/**
 * Un profesional solo abre el expediente de las personas a las que atiende.
 * Sin relación (ni acceso excepcional vigente), el servidor rechaza y lo audita.
 */
export async function exigirAccesoClinico(sesion, pacienteId) {
  if (sesion.rol !== "profesional") throw new ErrorApi("PROHIBIDO", "No tienes permiso para ver datos clínicos.");
  if (await relacionVigente(sesion.uid, pacienteId)) return "relacion";
  if (await accesoExcepcionalVigente(sesion.uid, pacienteId)) return "excepcional";
  await auditar(sesion, {
    accion: "acceso_denegado",
    recurso: "expediente",
    recursoId: pacienteId,
    pacienteId,
    resultado: "denegado",
  });
  throw new ErrorApi(
    "SIN_RELACION",
    "No tienes relación asistencial con esta persona. Si es necesario, puedes solicitar un acceso excepcional indicando el motivo.",
  );
}

export async function leerPaciente(pacienteId) {
  const snap = await db.collection("pacientes").doc(pacienteId).get();
  if (!snap.exists) throw noEncontrado("No existe esa ficha de paciente.");
  return doc(snap);
}

/** Crea o amplía la relación asistencial al reservar (vigente 2 años tras la cita). */
export function datosRelacion(profesionalId, pacienteId, finCita) {
  const hasta = new Date(finCita);
  hasta.setFullYear(hasta.getFullYear() + 2);
  return {
    ref: db.collection("relaciones").doc(idRelacion(profesionalId, pacienteId)),
    datos: { profesionalId, pacienteId, hasta: Timestamp.fromDate(hasta), origen: "cita" },
  };
}
