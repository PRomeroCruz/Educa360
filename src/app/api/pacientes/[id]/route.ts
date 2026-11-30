import { z } from "zod";
import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirAccesoClinico, leerPaciente } from "@/servidor/clinico";
import { cargarHistoria } from "@/servidor/historia";
import { auditar } from "@/servidor/auditoria";
import { presentarCitas } from "@/servidor/citas";
import { doc } from "@/servidor/utilidades";
import { esquemaContactoPaciente } from "@/dominio/esquemas";
import type { Cita } from "@/dominio/tipos";

/**
 * Ficha de un paciente.
 * - Profesional: expediente completo, solo con relación asistencial o acceso
 *   excepcional vigente. Cada apertura queda en la auditoría.
 * - Administración: datos de contacto y citas. Nunca contenido clínico.
 */
export const GET = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["profesional", "administracion"] });
  const { id } = await params;

  if (s.rol === "profesional") {
    const via = await exigirAccesoClinico(s, id);
    const [paciente, historia, citasSnap] = await Promise.all([
      leerPaciente(id),
      cargarHistoria(id, { soloPublicado: false, borradoresDe: s.uid }),
      db.collection("citas").where("pacienteId", "==", id).where("profesionalId", "==", s.uid).get(),
    ]);
    await auditar(s, {
      accion: "lectura_expediente",
      recurso: "expediente",
      recursoId: id,
      pacienteId: id,
      excepcional: via === "excepcional",
    });
    const citas = await presentarCitas(s, citasSnap.docs.map((d) => doc<Cita>(d)));
    return { paciente, ...historia, citas: citas.sort((a, b) => b.inicio.localeCompare(a.inicio)), acceso: via };
  }

  const paciente = await leerPaciente(id);
  const citasSnap = await db.collection("citas").where("pacienteId", "==", id).get();
  const citas = await presentarCitas(s, citasSnap.docs.map((d) => doc<Cita>(d)));
  return { paciente, citas: citas.sort((a, b) => b.inicio.localeCompare(a.inicio)) };
});

/** Administración actualiza contacto, verificación de identidad y estado. */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["administracion"] });
  if (s.rol !== "administracion") throw prohibido();
  const { id } = await params;
  await leerPaciente(id);
  const d = await cuerpo(
    req,
    esquemaContactoPaciente.extend({
      identidadVerificada: z.boolean().optional(),
      estado: z.enum(["activo", "inactivo"]).optional(),
    }),
  );
  await db.collection("pacientes").doc(id).update({ ...d, actualizadoEn: Timestamp.now() });
  return { ok: true };
});
