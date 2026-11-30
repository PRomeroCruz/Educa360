import { Timestamp } from "firebase-admin/firestore";
import { ruta, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc, leerVarios, nombreCompleto } from "@/servidor/utilidades";
import type { Asignacion, CasoFormativo, Paciente } from "@/dominio/tipos";

/**
 * Panel del tutor (Sprint 10): sus casos, las asignaciones y el alumnado al que
 * puede asignar. Solo profesionales marcados como tutores.
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional"] });
  if (!s.esTutor) throw prohibido("Solo los profesionales tutores gestionan casos formativos.");

  const [casosSnap, asigSnap, alumnosSnap] = await Promise.all([
    db.collection("casos").where("tutorId", "==", s.uid).get(),
    db.collection("asignaciones").where("tutorUid", "==", s.uid).get(),
    db.collection("usuarios").where("rol", "==", "alumno").where("activo", "==", true).get(),
  ]);
  const casos = casosSnap.docs.map((d) => doc<CasoFormativo>(d));
  const pacientes = await leerVarios<Paciente>("pacientes", casos.map((c) => c.pacienteId));
  const alumnos = alumnosSnap.docs.map((d) => ({ uid: d.id, nombre: `${d.get("nombre")} ${d.get("apellidos")}` }));
  const nombreAlumno = new Map(alumnos.map((a) => [a.uid, a.nombre]));
  const titulo = new Map(casos.map((c) => [c.id, c.titulo]));

  return {
    casos: casos.map((c) => ({ ...c, pacienteNombre: nombreCompleto(pacientes.get(c.pacienteId)) })),
    asignaciones: asigSnap.docs
      .map((d) => doc<Asignacion>(d))
      .map((a) => ({
        ...a,
        casoTitulo: titulo.get(a.casoId),
        alumnoNombre: nombreAlumno.get(a.alumnoUid) ?? "Alumno",
        vigente: !a.revocada && new Date(a.hasta).getTime() > Date.now(),
      }))
      .sort((a, b) => b.hasta.localeCompare(a.hasta)),
    alumnos,
    ahora: Timestamp.now().toDate().toISOString(),
  };
});
