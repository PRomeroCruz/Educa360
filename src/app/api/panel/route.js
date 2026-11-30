import { Timestamp } from "firebase-admin/firestore";
import { ruta } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { presentarCitas } from "@/servidor/citas";
import { catalogo } from "@/servidor/catalogo";
import { diaLocal, fechaLocal, partesEnZona, sumarDias } from "@/dominio/fechas";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

const tsDia = (dia) => Timestamp.fromDate(fechaLocal(dia, "00:00"));
const variacion = (actual, previo) => (previo === 0 ? (actual > 0 ? 100 : 0) : Math.round(((actual - previo) / previo) * 100));

async function panelPaciente(s) {
  const pacienteId = exigirPaciente(s);
  const [citasSnap, solSnap, convSnap] = await Promise.all([
    db.collection("citas").where("pacienteId", "==", pacienteId).where("inicio", ">=", Timestamp.now()).orderBy("inicio").limit(10).get(),
    db.collection("solicitudes").where("pacienteId", "==", pacienteId).get(),
    db.collection("conversaciones").where("pacienteId", "==", pacienteId).get(),
  ]);
  const proximas = citasSnap.docs.map((d) => doc(d)).filter((c) => c.estado === "pendiente" || c.estado === "confirmada");
  const hace30 = Date.now() - 30 * 86_400_000;
  const resultados = solSnap.docs.map((d) => doc(d)).filter((x) => x.publicadoEn && new Date(x.publicadoEn).getTime() > hace30);
  return {
    tipo: "paciente",
    proximas: await presentarCitas(s, proximas.slice(0, 4)),
    totalProximas: proximas.length,
    resultadosRecientes: resultados.length,
    mensajesSinLeer: convSnap.docs.reduce((n, d) => n + (d.get("noLeidosPaciente") || 0), 0),
  };
}

async function panelProfesional(s) {
  const hoy = diaLocal(new Date());
  const lunes = sumarDias(hoy, 1 - partesEnZona(new Date()).diaSemana);
  const [semanaSnap, solSnap, actosSnap, relSnap, convSnap] = await Promise.all([
    db
      .collection("citas")
      .where("profesionalId", "==", s.uid)
      .where("inicio", ">=", tsDia(lunes))
      .where("inicio", "<", tsDia(sumarDias(lunes, 7)))
      .get(),
    db.collection("solicitudes").where("profesionalId", "==", s.uid).get(),
    db.collection("actos").where("profesionalId", "==", s.uid).where("estado", "==", "borrador").get(),
    db.collection("relaciones").where("profesionalId", "==", s.uid).get(),
    db.collection("conversaciones").where("profesionalId", "==", s.uid).get(),
  ]);
  const semana = semanaSnap.docs.map((d) => doc(d)).filter((c) => c.estado !== "cancelada");
  const deHoy = semana.filter((c) => diaLocal(new Date(c.inicio)) === hoy).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const solicitudes = solSnap.docs.map((d) => doc(d));
  return {
    tipo: "profesional",
    hoy: await presentarCitas(s, deHoy),
    porDia: DIAS.map((etiqueta, i) => ({
      etiqueta,
      valor: semana.filter((c) => diaLocal(new Date(c.inicio)) === sumarDias(lunes, i)).length,
    })),
    citasSemana: semana.length,
    pacientesActivos: relSnap.docs.filter((r) => {
      const h = r.get("hasta");
      return !h || h.toMillis() > Date.now();
    }).length,
    borradores: actosSnap.size,
    pruebasPorRevisar: solicitudes.filter((x) => x.estado === "con_resultado" || (x.estado === "informada" && !x.publicadoEn)).length,
    mensajesSinLeer: convSnap.docs.reduce((n, d) => n + (d.get("noLeidosProfesional") || 0), 0),
  };
}

/**
 * Panel de administración con consultas de RECUENTO (count): Firestore cobra
 * 1 lectura por cada 1.000 documentos contados, en lugar de 1 por documento.
 * Solo se descargan las citas de hoy, que son las que se muestran en la lista.
 */
async function panelAdministracion(s) {
  const ahora = new Date();
  const p = partesEnZona(ahora);
  const hoy = diaLocal(ahora);
  const primerMes = (desplaz) => {
    const m = p.mes - 1 + desplaz;
    const anio = p.anio + Math.floor(m / 12);
    const mes = ((m % 12) + 12) % 12;
    return { dia: `${anio}-${String(mes + 1).padStart(2, "0")}-01`, etiqueta: MESES[mes] };
  };
  const meses = [-5, -4, -3, -2, -1, 0, 1].map(primerMes);
  const citas = db.collection("citas");
  const enRango = (desde, hasta) => citas.where("inicio", ">=", tsDia(desde)).where("inicio", "<", tsDia(hasta));
  const contar = async (q) => (await q.count().get()).data().count;
  const ESTADOS = ["confirmada", "pendiente", "atendida", "no_presentado", "cancelada"];
  const c = await catalogo();

  const [serieTotal, serieCanceladas, estadosMes, porEsp, pendientes, pacientesN, solPend, hoySnap] = await Promise.all([
    Promise.all(meses.slice(0, 6).map((m, i) => contar(enRango(m.dia, meses[i + 1].dia)))),
    Promise.all(meses.slice(0, 6).map((m, i) => contar(enRango(m.dia, meses[i + 1].dia).where("estado", "==", "cancelada")))),
    Promise.all(ESTADOS.map((e) => contar(enRango(meses[5].dia, meses[6].dia).where("estado", "==", e)))),
    Promise.all(
      c.especialidades.map((e) =>
        contar(
          enRango(meses[5].dia, meses[6].dia)
            .where("especialidadId", "==", e.id)
            .where("estado", "in", ["pendiente", "confirmada", "atendida", "no_presentado"]),
        ),
      ),
    ),
    contar(citas.where("estado", "==", "pendiente").where("inicio", ">=", Timestamp.now())),
    contar(db.collection("pacientes").where("estado", "==", "activo")),
    contar(db.collection("solicitudes").where("estado", "==", "solicitada")),
    enRango(hoy, sumarDias(hoy, 1)).get(),
  ]);

  const serie = meses.slice(0, 6).map((m, i) => ({ etiqueta: m.etiqueta, valor: serieTotal[i] - serieCanceladas[i] }));
  const [confirmadas, pendientesMes, atendidas, noPresentados, canceladas] = estadosMes;
  const deHoy = hoySnap.docs
    .map((d) => doc(d))
    .filter((x) => x.estado !== "cancelada")
    .sort((a, b) => a.inicio.localeCompare(b.inicio));

  return {
    tipo: "administracion",
    citasHoy: deHoy.length,
    pendientes,
    pacientes: pacientesN,
    pruebasSinIniciar: solPend,
    mes: {
      total: serie[5].valor,
      variacion: variacion(serie[5].valor, serie[4].valor),
      confirmadas,
      pendientes: pendientesMes,
      atendidas,
      canceladas,
      noPresentados,
    },
    serie,
    porEspecialidad: c.especialidades
      .map((e, i) => ({ etiqueta: e.nombre, valor: porEsp[i] }))
      .filter((x) => x.valor > 0)
      .sort((a, b) => b.valor - a.valor),
    hoy: await presentarCitas(s, deHoy.slice(0, 8)),
  };
}

/** Resumen del inicio según el perfil, calculado en el servidor con datos reales. */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente", "profesional", "administracion"] });
  if (s.rol === "paciente") return panelPaciente(s);
  if (s.rol === "profesional") return panelProfesional(s);
  return panelAdministracion(s);
});
