import { ruta, noEncontrado } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";

export const DELETE = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  await exigir(req, { roles: ["administracion"] });
  const { id } = await params;
  const ref = db.collection("bloqueos").doc(id);
  if (!(await ref.get()).exists) throw noEncontrado();
  await ref.delete();
  return { ok: true };
});
