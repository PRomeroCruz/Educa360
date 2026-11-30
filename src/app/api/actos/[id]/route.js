import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { actoDelProfesional } from "@/servidor/actos";
import { esquemaActo } from "@/dominio/esquemas";

/** Guardado del borrador (se llama en cada pausa de escritura: no se pierde trabajo). */
export const PATCH = ruta(async (req, { params }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const d = await cuerpo(req, esquemaActo);
  const { ref } = await actoDelProfesional(s, id, { soloBorrador: true });
  const actualizadoEn = Timestamp.now();
  await ref.update({ ...d, actualizadoEn });
  return { ok: true, actualizadoEn: actualizadoEn.toDate().toISOString() };
});
