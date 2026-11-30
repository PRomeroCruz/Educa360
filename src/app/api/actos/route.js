import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirAccesoClinico } from "@/servidor/clinico";
import { auditar } from "@/servidor/auditoria";
import { esquemaNuevoActo } from "@/dominio/esquemas";

/**
 * Nuevo acto clínico en borrador (Sprint 8), vinculado a la cita y a la relación
 * asistencial. El borrador no lo ve el paciente.
 */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const d = await cuerpo(req, esquemaNuevoActo);
  await exigirAccesoClinico(s, d.pacienteId);

  if (d.citaId) {
    const cita = await db.collection("citas").doc(d.citaId).get();
    if (!cita.exists || cita.get("pacienteId") !== d.pacienteId || cita.get("profesionalId") !== s.uid) {
      throw new ErrorApi("DATOS_NO_VALIDOS", "La cita no corresponde a este paciente.");
    }
    const yaTiene = await db.collection("actos").where("citaId", "==", d.citaId).limit(1).get();
    if (!yaTiene.empty) return { id: yaTiene.docs[0].id };
  }

  const ahora = Timestamp.now();
  const ref = await db.collection("actos").add({
    pacienteId: d.pacienteId,
    profesionalId: s.uid,
    citaId: d.citaId ?? null,
    estado: "borrador",
    motivo: "",
    exploracion: "",
    valoracion: "",
    plan: "",
    diagnosticos: [],
    firmadoEn: null,
    creadoEn: ahora,
    actualizadoEn: ahora,
  });
  await auditar(s, { accion: "acto_creado", recurso: "acto", recursoId: ref.id, pacienteId: d.pacienteId });
  return { id: ref.id };
});
