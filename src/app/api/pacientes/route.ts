import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, conflicto } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { ahora, doc, leerVarios } from "@/servidor/utilidades";
import { esquemaAltaPaciente } from "@/dominio/esquemas";
import type { Paciente } from "@/dominio/tipos";

/** Datos de contacto: lo que pueden ver administración y el profesional en listados. */
const contacto = (p: Paciente) => ({
  id: p.id,
  nombre: p.nombre,
  apellidos: p.apellidos,
  documento: p.documento,
  fechaNacimiento: p.fechaNacimiento,
  email: p.email,
  telefono: p.telefono,
  estado: p.estado,
  identidadVerificada: p.identidadVerificada,
  tieneCuenta: !!p.uid,
});

/**
 * - Profesional: SOLO las personas con las que tiene relación asistencial vigente.
 * - Administración: todas las fichas (datos de contacto, nunca clínicos).
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional", "administracion"] });
  if (s.rol === "profesional") {
    const rel = await db.collection("relaciones").where("profesionalId", "==", s.uid).get();
    const vigentes = rel.docs.filter((r) => {
      const hasta = r.get("hasta") as Timestamp | null;
      return !hasta || hasta.toMillis() > Date.now();
    });
    const pacientes = await leerVarios<Paciente>("pacientes", vigentes.map((r) => r.get("pacienteId") as string));
    const desde = new Map(vigentes.map((r) => [r.get("pacienteId") as string, (r.get("desde") as Timestamp | undefined)?.toDate().toISOString() ?? null]));
    return {
      pacientes: [...pacientes.values()]
        .map((p) => ({ ...contacto(p), relacionDesde: desde.get(p.id) ?? null }))
        .sort((a, b) => a.apellidos.localeCompare(b.apellidos)),
    };
  }
  const snap = await db.collection("pacientes").orderBy("apellidos").limit(1000).get();
  return { pacientes: snap.docs.map((d) => contacto(doc<Paciente>(d))) };
});

/** Alta de paciente en la clínica (sin cuenta; podrá registrarse después con su DNI). */
export const POST = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaAltaPaciente);
  const existe = await db.collection("pacientes").where("documento", "==", d.documento).limit(1).get();
  if (!existe.empty) throw conflicto("Ya hay una ficha con ese DNI/NIE.");
  const ref = await db.collection("pacientes").add({
    ...d,
    uid: null,
    estado: "activo",
    identidadVerificada: true, // dado de alta en persona en la clínica
    creadoEn: ahora(),
  });
  return { id: ref.id };
});
