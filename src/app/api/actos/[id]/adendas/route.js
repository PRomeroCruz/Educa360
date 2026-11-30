import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { actoDelProfesional } from "@/servidor/actos";
import { auditar } from "@/servidor/auditoria";
import { esquemaAdenda } from "@/dominio/esquemas";

/**
 * Adenda (Sprint 8): la única forma de corregir un acto firmado. Es un texto
 * nuevo con fecha y autor que queda junto al original, sin sustituirlo.
 */
export const POST = ruta(async (req, { params }) => {
  const s = await exigir(req, { roles: ["profesional"] });
  const { id } = await params;
  const { texto } = await cuerpo(req, esquemaAdenda);
  const { ref, acto } = await actoDelProfesional(s, id, { soloBorrador: false });
  if (acto.estado !== "firmado") throw new ErrorApi("CONFLICTO", "Un borrador se corrige editándolo; las adendas son para actos firmados.");
  const nueva = await ref.collection("adendas").add({ texto, autorId: s.uid, pacienteId: acto.pacienteId, creadoEn: Timestamp.now() });
  await auditar(s, { accion: "adenda_creada", recurso: "acto", recursoId: id, pacienteId: acto.pacienteId });
  return { id: nueva.id };
});
