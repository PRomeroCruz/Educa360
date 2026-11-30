import { ruta, cuerpo } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc, ahora } from "@/servidor/utilidades";
import { esquemaBloqueo } from "@/dominio/esquemas";
import { diaLocal } from "@/dominio/fechas";
import type { Bloqueo } from "@/dominio/tipos";

/** Bloqueos puntuales, vacaciones y festivos que aún no han terminado (Sprint 7). */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["administracion", "profesional"] });
  const snap = await db.collection("bloqueos").where("hasta", ">=", diaLocal(new Date())).get();
  return { bloqueos: snap.docs.map((d) => doc<Bloqueo>(d)).sort((a, b) => a.desde.localeCompare(b.desde)) };
});

export const POST = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaBloqueo);
  const ref = await db.collection("bloqueos").add({
    ...d,
    sedeId: d.alcance === "sede" ? d.sedeId : d.alcance === "profesional" ? (d.sedeId ?? null) : null,
    profesionalId: d.alcance === "profesional" ? d.profesionalId : null,
    horaInicio: d.horaInicio ?? null,
    horaFin: d.horaFin ?? null,
    creadoEn: ahora(),
  });
  return { id: ref.id };
});
