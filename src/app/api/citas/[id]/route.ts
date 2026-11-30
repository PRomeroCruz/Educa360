import { ruta, cuerpo } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { cambiarCita } from "@/servidor/citas";
import { esquemaAccionCita } from "@/dominio/esquemas";

/** Cancelar, confirmar, registrar asistencia o mover (Sprint 7). */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["paciente", "profesional", "administracion"] });
  const { id } = await params;
  return cambiarCita(s, id, await cuerpo(req, esquemaAccionCita));
});
