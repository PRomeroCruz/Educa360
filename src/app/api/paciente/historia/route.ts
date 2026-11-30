import { ruta } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { cargarHistoria } from "@/servidor/historia";
import { auditar } from "@/servidor/auditoria";

/**
 * Historia clínica para su propietario (Sprint 8): solo actos firmados y resultados
 * publicados. Consultar la propia historia también deja rastro en la auditoría.
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente"] });
  const pacienteId = exigirPaciente(s);
  const historia = await cargarHistoria(pacienteId, { soloPublicado: true });
  await auditar(s, { accion: "lectura_historia_propia", recurso: "historia", recursoId: pacienteId, pacienteId });
  return historia;
});
