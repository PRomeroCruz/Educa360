import "server-only";
import { db } from "./firebase";
import { doc, leerVarios } from "./utilidades";
import { nombres } from "./catalogo";

/** Historia clínica de un paciente: actos (con adendas) y solicitudes de prueba. */
export async function cargarHistoria(pacienteId, o) {
  const [actosSnap, solSnap, n] = await Promise.all([
    db.collection("actos").where("pacienteId", "==", pacienteId).get(),
    db.collection("solicitudes").where("pacienteId", "==", pacienteId).get(),
    nombres(),
  ]);

  let actos = actosSnap.docs.map((d) => doc(d));
  actos = actos.filter((a) => a.estado === "firmado" || (!o.soloPublicado && a.profesionalId === o.borradoresDe));

  // Todas las adendas del paciente en UNA consulta (antes: una por acto firmado).
  const adendasPorActo = new Map();
  if (actos.some((a) => a.estado === "firmado")) {
    const snap = await db.collectionGroup("adendas").where("pacienteId", "==", pacienteId).get();
    const lista = snap.docs.map((d) => ({ ...doc(d), actoId: d.ref.parent.parent?.id ?? "" }));
    const usuarios = await leerVarios(
      "usuarios",
      lista.map((x) => x.autorId),
    );
    for (const ad of lista.sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))) {
      const u = usuarios.get(ad.autorId);
      const { actoId, ...adenda } = ad;
      adendasPorActo.set(actoId, [
        ...(adendasPorActo.get(actoId) ?? []),
        { ...adenda, autorNombre: u ? `${u.nombre} ${u.apellidos}` : "Profesional" },
      ]);
    }
  }

  const actosFinal = actos
    .map((a) => ({ ...a, profesionalNombre: n.nombreProfesional(a.profesionalId), adendas: adendasPorActo.get(a.id) ?? [] }))
    .sort((x, y) => (y.firmadoEn ?? y.actualizadoEn).localeCompare(x.firmadoEn ?? x.actualizadoEn));

  let solicitudes = solSnap.docs.map((d) => doc(d));
  if (o.soloPublicado) solicitudes = solicitudes.filter((x) => !!x.publicadoEn);
  const solicitudesFinal = solicitudes
    .map((x) => ({ ...x, profesionalNombre: n.nombreProfesional(x.profesionalId) }))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));

  return { actos: actosFinal, solicitudes: solicitudesFinal };
}
