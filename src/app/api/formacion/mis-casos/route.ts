import { ruta } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc, leerVarios } from "@/servidor/utilidades";
import type { Asignacion, CasoFormativo, Usuario } from "@/dominio/tipos";

/** El alumno ve SOLO sus asignaciones, con su estado (vigente, caducada, retirada). */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["alumno"] });
  const snap = await db.collection("asignaciones").where("alumnoUid", "==", s.uid).get();
  const asignaciones = snap.docs.map((d) => doc<Asignacion>(d));
  const [casos, tutores] = await Promise.all([
    leerVarios<CasoFormativo>("casos", asignaciones.map((a) => a.casoId)),
    leerVarios<Usuario>("usuarios", asignaciones.map((a) => a.tutorUid)),
  ]);
  return {
    asignaciones: asignaciones
      .map((a) => {
        const t = tutores.get(a.tutorUid);
        return {
          id: a.id,
          casoTitulo: casos.get(a.casoId)?.titulo ?? "Caso",
          tutorNombre: t ? `${t.nombre} ${t.apellidos}` : "Tutor",
          alcance: a.alcance,
          desde: a.desde,
          hasta: a.hasta,
          estado: a.revocada ? "retirada" : new Date(a.hasta).getTime() <= Date.now() ? "caducada" : "vigente",
        };
      })
      .sort((a, b) => b.hasta.localeCompare(a.hasta)),
  };
});
