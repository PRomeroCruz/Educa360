import { Timestamp, type Query } from "firebase-admin/firestore";
import { ruta, cuerpo, parametros, prohibido } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { presentarCitas, reservar } from "@/servidor/citas";
import { esquemaFiltroCitas, esquemaReserva } from "@/dominio/esquemas";
import type { Cita } from "@/dominio/tipos";

/**
 * Lista de citas según el perfil:
 * - paciente: las suyas, pasadas y futuras.
 * - profesional: su agenda.
 * - administración: todas (sin el motivo, que es clínico), con filtros.
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente", "profesional", "administracion"] });
  const f = parametros(req, esquemaFiltroCitas);

  let q: Query = db.collection("citas");
  if (s.rol === "paciente") q = q.where("pacienteId", "==", exigirPaciente(s));
  else if (s.rol === "profesional") q = q.where("profesionalId", "==", s.uid);
  else {
    if (f.profesionalId) q = q.where("profesionalId", "==", f.profesionalId);
    if (f.pacienteId) q = q.where("pacienteId", "==", f.pacienteId);
  }
  if (s.rol === "profesional" && f.pacienteId) q = q.where("pacienteId", "==", f.pacienteId);
  if (f.desde) q = q.where("inicio", ">=", Timestamp.fromDate(new Date(f.desde)));
  if (f.hasta) q = q.where("inicio", "<", Timestamp.fromDate(new Date(f.hasta)));
  q = q.orderBy("inicio", "asc").limit(500);

  const snap = await q.get();
  let citas = snap.docs.map((d) => doc<Cita>(d));
  if (f.estado) citas = citas.filter((c) => c.estado === f.estado);
  return { citas: await presentarCitas(s, citas) };
});

/** Reserva una cita (paciente para sí mismo; administración para cualquier paciente). */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente", "administracion"] });
  const d = await cuerpo(req, esquemaReserva);
  if (s.rol === "paciente" && d.pacienteId && d.pacienteId !== s.pacienteId) throw prohibido();
  return reservar(s, d);
});
