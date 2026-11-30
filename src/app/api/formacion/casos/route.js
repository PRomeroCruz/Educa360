import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { exigirAccesoClinico } from "@/servidor/clinico";
import { esquemaCaso } from "@/dominio/esquemas";

/** El tutor convierte el expediente de un paciente suyo en caso formativo. */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["profesional"] });
  if (!s.esTutor) throw prohibido("Solo los profesionales tutores crean casos formativos.");
  const d = await cuerpo(req, esquemaCaso);
  await exigirAccesoClinico(s, d.pacienteId);
  const ref = await db.collection("casos").add({ ...d, tutorId: s.uid, creadoEn: Timestamp.now() });
  return { id: ref.id };
});
