import { Timestamp } from "firebase-admin/firestore";
import { ruta, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { actoDelProfesional } from "@/servidor/actos";
import { auditar } from "@/servidor/auditoria";
import { notificar } from "@/servidor/notificaciones";
import { leerPaciente } from "@/servidor/clinico";
import { db } from "@/servidor/firebase";

/**
 * Firma (Sprint 8). A partir de aquí el acto no se modifica; las reglas de
 * Firestore también lo impiden. Al firmar, el paciente lo ve en su historia
 * y, si la cita seguía abierta, se marca como atendida.
 */
export const POST = ruta(async (req, { params }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const { ref, acto } = await actoDelProfesional(s, id, { soloBorrador: true });
  if (!acto.motivo.trim() || !acto.valoracion.trim()) {
    throw new ErrorApi("DATOS_NO_VALIDOS", "Para firmar, completa al menos el motivo y la valoración.");
  }

  await db.runTransaction(async (tx) => {
    // En una transacción, todas las lecturas van antes que las escrituras.
    const cita = acto.citaId ? db.collection("citas").doc(acto.citaId) : null;
    const [actual, c] = await Promise.all([tx.get(ref), cita ? tx.get(cita) : Promise.resolve(null)]);
    if (actual.get("estado") === "firmado") throw new ErrorApi("CONFLICTO", "Este acto ya estaba firmado.");
    tx.update(ref, { estado: "firmado", firmadoEn: Timestamp.now(), actualizadoEn: Timestamp.now() });
    if (cita && c?.exists && ["pendiente", "confirmada"].includes(c.get("estado"))) tx.update(cita, { estado: "atendida" });
  });

  await auditar(s, { accion: "acto_firmado", recurso: "acto", recursoId: id, pacienteId: acto.pacienteId });
  const paciente = await leerPaciente(acto.pacienteId);
  await notificar(paciente.uid, "Nueva información en tu historia", "Tu profesional ha cerrado una consulta.", "/paciente/historia");
  return { ok: true };
});
