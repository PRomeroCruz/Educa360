import { Timestamp } from "firebase-admin/firestore";
import { ruta } from "@/servidor/errores";
import { exigir, exigirPaciente, type Sesion } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import { presentarCitas } from "@/servidor/citas";
import { nombres } from "@/servidor/catalogo";
import { diaLocal, fechaLocal, partesEnZona, sumarDias } from "@/dominio/fechas";
import type { Cita, SolicitudPrueba } from "@/dominio/tipos";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

const tsDia = (dia: string) => Timestamp.fromDate(fechaLocal(dia, "00:00"));
const variacion = (actual: number, previo: number) => (previo === 0 ? (actual > 0 ? 100 : 0) : Math.round(((actual - previo) / previo) * 100));

async function panelPaciente(s: Sesion) {
  const pacienteId = exigirPaciente(s);
  const [citasSnap, solSnap, convSnap] = await Promise.all([
    db.collection("citas").where("pacienteId", "==", pacienteId).where("inicio", ">=", Timestamp.now()).orderBy("inicio").limit(10).get(),
    db.collection("solicitudes").where("pacienteId", "==", pacienteId).get(),
    db.collection("conversaciones").where("pacienteId", "==", pacienteId).get(),
  ]);
  const proximas = citasSnap.docs.map((d) => doc<Cita>(d)).filter((c) => c.estado === "pendiente" || c.estado === "confirmada");
  const hace30 = Date.now() - 30 * 86_400_000;
  const resultados = solSnap.docs.map((d) => doc<SolicitudPrueba>(d)).filter((x) => x.publicadoEn && new Date(x.publicadoEn).getTime() > hace30);
  return {
    tipo: "paciente" as const,
    proximas: await presentarCitas(s, proximas.slice(0, 4)),
    totalProximas: proximas.length,
    resultadosRecientes: resultados.length,
    mensajesSinLeer: convSnap.docs.reduce((n, d) => n + ((d.get("noLeidosPaciente") as number) || 0), 0),
  };
}

async function panelProfesional(s: Sesion) {
  const hoy = diaLocal(new Date());
  const lunes = sumarDias(hoy, 1 - partesEnZona(new Date()).diaSemana);
  const [semanaSnap, solSnap, actosSnap, relSnap, convSnap] = await Promise.all([
    db.collection("citas").where("profesionalId", "==", s.uid).where("inicio", ">=", tsDia(lunes)).where("inicio", "<", tsDia(sumarDias(lunes, 7))).get(),
    db.collection("solicitudes").where("profesionalId", "==", s.uid).get(),
    db.collection("actos").where("profesionalId", "==", s.uid).where("estado", "==", "borrador").get(),
    db.collection("relaciones").where("profesionalId", "==", s.uid).get(),
    db.collection("conversaciones").where("profesionalId", "==", s.uid).get(),
  ]);
  const semana = semanaSnap.docs.map((d) => doc<Cita>(d)).filter((c) => c.estado !== "cancelada");
  const deHoy = semana.filter((c) => diaLocal(new Date(c.inicio)) === hoy).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const solicitudes = solSnap.docs.map((d) => doc<SolicitudPrueba>(d));
  return {
    tipo: "profesional" as const,
    hoy: await presentarCitas(s, deHoy),
    porDia: DIAS.map((etiqueta, i) => ({ etiqueta, valor: semana.filter((c) => diaLocal(new Date(c.inicio)) === sumarDias(lunes, i)).length })),
    citasSemana: semana.length,
    pacientesActivos: relSnap.docs.filter((r) => {
      const h = r.get("hasta") as Timestamp | null;
      return !h || h.toMillis() > Date.now();
    }).length,
    borradores: actosSnap.size,
    pruebasPorRevisar: solicitudes.filter((x) => x.estado === "con_resultado" || (x.estado === "informada" && !x.publicadoEn)).length,
    mensajesSinLeer: convSnap.docs.reduce((n, d) => n + ((d.get("noLeidosProfesional") as number) || 0), 0),
  };
}

async function panelAdministracion(s: Sesion) {
  const ahora = new Date();
  const p = partesEnZona(ahora);
  const hoy = diaLocal(ahora);
  const primerMes = (desplaz: number) => {
    const m = p.mes - 1 + desplaz;
    const anio = p.anio + Math.floor(m / 12);
    const mes = ((m % 12) + 12) % 12;
    return { dia: `${anio}-${String(mes + 1).padStart(2, "0")}-01`, etiqueta: MESES[mes] };
  };
  const meses = [-5, -4, -3, -2, -1, 0].map(primerMes);
  const [periodoSnap, pacientesN, solPend] = await Promise.all([
    db.collection("citas").where("inicio", ">=", tsDia(meses[0].dia)).where("inicio", "<", tsDia(primerMes(1).dia)).get(),
    db.collection("pacientes").where("estado", "==", "activo").count().get(),
    db.collection("solicitudes").where("estado", "==", "solicitada").count().get(),
  ]);
  const citas = periodoSnap.docs.map((d) => doc<Cita & { especialidadId?: string }>(d));
  const delMes = (i: number) =>
    citas.filter((c) => c.inicio >= fechaLocal(meses[i].dia, "00:00").toISOString() && c.inicio < fechaLocal(i === 5 ? primerMes(1).dia : meses[i + 1].dia, "00:00").toISOString());
  const mesActual = delMes(5);
  const mesAnterior = delMes(4);
  const deHoy = citas.filter((c) => diaLocal(new Date(c.inicio)) === hoy && c.estado !== "cancelada").sort((a, b) => a.inicio.localeCompare(b.inicio));
  const n = await nombres();
  const porEspecialidad = new Map<string, number>();
  for (const c of mesActual.filter((x) => x.estado !== "cancelada")) {
    const nombre = n.especialidad.get(c.especialidadId ?? "")?.nombre ?? "Otras";
    porEspecialidad.set(nombre, (porEspecialidad.get(nombre) ?? 0) + 1);
  }
  const cuenta = (l: Cita[], e: Cita["estado"]) => l.filter((c) => c.estado === e).length;

  return {
    tipo: "administracion" as const,
    citasHoy: deHoy.length,
    pendientes: citas.filter((c) => c.estado === "pendiente" && c.inicio >= ahora.toISOString()).length,
    pacientes: pacientesN.data().count,
    pruebasSinIniciar: solPend.data().count,
    mes: {
      total: mesActual.filter((c) => c.estado !== "cancelada").length,
      variacion: variacion(mesActual.filter((c) => c.estado !== "cancelada").length, mesAnterior.filter((c) => c.estado !== "cancelada").length),
      confirmadas: cuenta(mesActual, "confirmada"),
      pendientes: cuenta(mesActual, "pendiente"),
      atendidas: cuenta(mesActual, "atendida"),
      canceladas: cuenta(mesActual, "cancelada"),
      noPresentados: cuenta(mesActual, "no_presentado"),
    },
    serie: meses.map((m, i) => ({ etiqueta: m.etiqueta, valor: delMes(i).filter((c) => c.estado !== "cancelada").length })),
    porEspecialidad: [...porEspecialidad.entries()].map(([etiqueta, valor]) => ({ etiqueta, valor })).sort((a, b) => b.valor - a.valor),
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
