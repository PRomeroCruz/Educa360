import { ruta } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { asignacionVigente } from "@/servidor/formacion";
import { leerPaciente } from "@/servidor/clinico";
import { cargarHistoria } from "@/servidor/historia";
import { auditar } from "@/servidor/auditoria";
import { enmascararPaciente, enmascararTexto } from "@/dominio/enmascarado";
import type { AlcanceAsignacion } from "@/dominio/tipos";

/**
 * Caso formativo enmascarado EN EL SERVIDOR (Sprint 10). La respuesta que llega
 * al navegador del alumno no contiene nombre, apellidos, documento, teléfono,
 * dirección ni correo, y la fecha de nacimiento va reducida al año.
 * Solo incluye las partes del expediente que el tutor decidió (alcance).
 */
export const GET = ruta(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const s = await exigir(req, { roles: ["alumno"] });
  const { id } = await params;
  const asignacion = await asignacionVigente(s, id);
  const caso = await db.collection("casos").doc(asignacion.get("casoId")).get();
  const pacienteId = caso.get("pacienteId") as string;
  const alcance = asignacion.get("alcance") as AlcanceAsignacion;

  const [paciente, historia] = await Promise.all([leerPaciente(pacienteId), cargarHistoria(pacienteId, { soloPublicado: true })]);
  const ocultar = (t: string | null | undefined) => (t ? enmascararTexto(t, paciente) : t ?? null);

  await auditar(s, { accion: "lectura_caso_formativo", recurso: "caso", recursoId: caso.id, pacienteId });

  return {
    caso: { titulo: caso.get("titulo") as string, hasta: asignacion.get("hasta").toDate().toISOString(), alcance },
    paciente: enmascararPaciente(paciente),
    actos: alcance.historia || alcance.diagnosticos
      ? historia.actos.map((a) => ({
          id: a.id,
          fecha: a.firmadoEn,
          profesional: "Profesional responsable",
          ...(alcance.historia
            ? { motivo: ocultar(a.motivo), exploracion: ocultar(a.exploracion), valoracion: ocultar(a.valoracion), plan: ocultar(a.plan) }
            : {}),
          diagnosticos: alcance.diagnosticos ? a.diagnosticos.map((d) => ({ codigo: d.codigo, descripcion: ocultar(d.descripcion) })) : [],
          adendas: alcance.historia ? (a.adendas ?? []).map((x) => ({ id: x.id, fecha: x.creadoEn, texto: ocultar(x.texto) })) : [],
        }))
      : [],
    pruebas: alcance.pruebas
      ? historia.solicitudes.map((p) => ({
          id: p.id,
          fecha: p.creadoEn,
          tipo: ocultar(p.tipo),
          estado: p.estado,
          resultado: ocultar(p.resultado),
          informe: ocultar(p.informe),
        }))
      : [],
  };
});
