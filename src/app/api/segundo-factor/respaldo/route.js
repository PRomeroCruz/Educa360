import { ruta, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { generarRespaldo } from "@/servidor/respaldo";
import { auditar } from "@/servidor/auditoria";
import { ahora } from "@/servidor/utilidades";

/**
 * Genera códigos de respaldo nuevos y anula los anteriores.
 * Exige haber pasado el segundo factor en este inicio de sesión.
 */
export const POST = ruta(async (req) => {
  const s = await exigir(req);
  if (!s.segundoFactor.requerido) throw new ErrorApi("PROHIBIDO", "Tu perfil no usa segundo factor.");

  const ref = db.collection("segundo_factor").doc(s.uid);
  const snap = await ref.get();
  if (snap.get("activo") !== true) throw new ErrorApi("CONFLICTO", "Primero activa la verificación en dos pasos.");

  const { codigos, guardados } = generarRespaldo(s.uid);
  await ref.update({ respaldo: guardados, respaldoCreadoEn: ahora() });
  await auditar(s, { accion: "codigos_respaldo_regenerados", recurso: "cuenta", recursoId: s.uid });
  return { codigos };
});
