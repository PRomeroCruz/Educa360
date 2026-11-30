import { ruta, cuerpo, conflicto, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc, ahora } from "@/servidor/utilidades";
import { catalogo } from "@/servidor/catalogo";
import { esquemaAgenda } from "@/dominio/esquemas";
import { franjasSeSolapan } from "@/dominio/huecos";

const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

/** Plantillas semanales de disponibilidad (Sprint 7). */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["administracion", "profesional"] });
  const profesionalId = new URL(req.url).searchParams.get("profesionalId");
  let q = db.collection("agendas").where("activa", "==", true);
  if (profesionalId) q = q.where("profesionalId", "==", profesionalId);
  const snap = await q.get();
  return {
    agendas: snap.docs.map((d) => doc(d)).sort((a, b) => a.diaSemana - b.diaSemana || a.inicio.localeCompare(b.inicio)),
  };
});

export const POST = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaAgenda);

  const c = await catalogo();
  const prof = c.profesionales.find((p) => p.id === d.profesionalId);
  if (!prof) throw new ErrorApi("DATOS_NO_VALIDOS", "Ese profesional no existe.");
  if (!prof.sedeIds.includes(d.sedeId)) {
    throw new ErrorApi("DATOS_NO_VALIDOS", "El profesional no está asignado a esa sede. Añádela en su ficha.");
  }

  // Sin solapes de la misma persona, ni siquiera entre sedes distintas.
  const existentes = await db.collection("agendas").where("profesionalId", "==", d.profesionalId).where("activa", "==", true).get();
  const choque = existentes.docs.map((x) => doc(x)).find((a) => franjasSeSolapan(a, d));
  if (choque) {
    const sede = c.sedes.find((s) => s.id === choque.sedeId)?.nombre ?? "otra sede";
    throw conflicto(
      `Se solapa con la franja del ${DIAS[choque.diaSemana]} de ${choque.inicio} a ${choque.fin} en ${sede}. Una persona no puede estar en dos sitios a la vez.`,
    );
  }

  const ref = await db.collection("agendas").add({ ...d, activa: true, creadoEn: ahora() });
  return { id: ref.id };
});
