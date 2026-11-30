import { Timestamp } from "firebase-admin/firestore";
import { ruta, noEncontrado, prohibido } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";

/** El tutor retira el acceso antes de la fecha de fin. */
export const DELETE = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const ref = db.collection("asignaciones").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado();
  if (snap.get("tutorUid") !== s.uid) throw prohibido();
  await ref.update({ revocada: true, revocadaEn: Timestamp.now() });
  await auditar(s, { accion: "asignacion_revocada", recurso: "asignacion", recursoId: id });
  return { ok: true };
});
