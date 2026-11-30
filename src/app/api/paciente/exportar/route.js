import { ruta } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { leerPaciente } from "@/servidor/clinico";
import { cargarHistoria } from "@/servidor/historia";
import { presentarCitas } from "@/servidor/citas";
import { auditar } from "@/servidor/auditoria";

/**
 * Copia de los datos del paciente (RGPD, derechos de acceso y portabilidad,
 * arts. 15 y 20): ficha, citas e historia publicada en un formato estructurado.
 * La usa tanto la descarga en JSON como el informe imprimible en PDF.
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente"] });
  const pacienteId = exigirPaciente(s);

  const [paciente, historia, citasSnap] = await Promise.all([
    leerPaciente(pacienteId),
    cargarHistoria(pacienteId, { soloPublicado: true }),
    db.collection("citas").where("pacienteId", "==", pacienteId).orderBy("inicio", "asc").limit(500).get(),
  ]);
  const citas = await presentarCitas(
    s,
    citasSnap.docs.map((d) => doc(d)).reverse(),
  );

  await auditar(s, { accion: "exportacion_datos_propios", recurso: "historia", recursoId: pacienteId, pacienteId });

  // Solo lo que es del paciente: sin campos internos de búsqueda ni marcas técnicas.
  const { busqueda, semilla, ...ficha } = paciente ?? {};
  return {
    generadoEn: new Date().toISOString(),
    aviso: "Copia de tus datos en Educa360. Contiene información de salud: guárdala en un lugar seguro.",
    paciente: ficha,
    citas: citas.map(({ pacienteId: _p, profesionalId: _pr, sedeId: _s, servicioId: _se, ...c }) => c),
    consultas: historia.actos.map((a) => ({
      fecha: a.firmadoEn ?? a.actualizadoEn,
      profesional: a.profesionalNombre,
      motivo: a.motivo,
      exploracion: a.exploracion,
      valoracion: a.valoracion,
      plan: a.plan,
      diagnosticos: a.diagnosticos,
      adendas: (a.adendas ?? []).map((x) => ({ fecha: x.creadoEn, autor: x.autorNombre, texto: x.texto })),
    })),
    resultados: historia.solicitudes.map((p) => ({
      tipo: p.tipo,
      publicadoEn: p.publicadoEn,
      profesional: p.profesionalNombre,
      resultado: p.resultado,
      informe: p.informe,
    })),
  };
});
