import { ruta, noEncontrado } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { ahora } from "@/servidor/utilidades";

/** Retira una franja. Las citas ya reservadas se mantienen. */
export const DELETE = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await exigir(req, { roles: ["administracion"] });
  const { id } = await params;
  const ref = db.collection("agendas").doc(id);
  if (!(await ref.get()).exists) throw noEncontrado();
  await ref.update({ activa: false, retiradaEn: ahora() });
  return { ok: true };
});
