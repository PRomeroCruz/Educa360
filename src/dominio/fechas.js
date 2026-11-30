/**
 * Fechas en la zona horaria de la clínica (Europe/Madrid), sin dependencias.
 * Las agendas se definen en hora local ("09:00"); las citas se guardan en UTC.
 */

export const ZONA = "Europe/Madrid";

const partesFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const DIAS_EN = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Descompone un instante en sus partes en hora de Madrid. */
export function partesEnZona(fecha) {
  const p = {};
  for (const parte of partesFmt.formatToParts(fecha)) p[parte.type] = parte.value;
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour),
    minuto: Number(p.minute),
    diaSemana: DIAS_EN[p.weekday] ?? 1,
  };
}

/** Diferencia (ms) entre la hora de Madrid y UTC en ese instante. */
function desfase(instante) {
  const p = partesEnZona(new Date(instante));
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto);
  return comoUtc - Math.floor(instante / 60000) * 60000;
}

/** Convierte "YYYY-MM-DD" + "HH:mm" en hora de Madrid a un Date (UTC). */
export function fechaLocal(diaISO, hhmm) {
  const [a, m, d] = diaISO.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const supuesto = Date.UTC(a, m - 1, d, h, mi);
  let instante = supuesto - desfase(supuesto);
  // Segunda pasada por si el cambio de hora cae entre medias.
  instante = supuesto - desfase(instante);
  return new Date(instante);
}

/** "YYYY-MM-DD" del instante en hora de Madrid. */
export function diaLocal(fecha) {
  const p = partesEnZona(fecha);
  return `${p.anio}-${String(p.mes).padStart(2, "0")}-${String(p.dia).padStart(2, "0")}`;
}

/** "HH:mm" del instante en hora de Madrid. */
export function horaLocal(fecha) {
  const p = partesEnZona(fecha);
  return `${String(p.hora).padStart(2, "0")}:${String(p.minuto).padStart(2, "0")}`;
}

/** Suma días a un "YYYY-MM-DD" (sin problemas de cambio de hora). */
export function sumarDias(diaISO, dias) {
  const [a, m, d] = diaISO.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  return f.toISOString().slice(0, 10);
}

/** Día de la semana (1 = lunes … 7 = domingo) de un "YYYY-MM-DD". */
export function diaSemana(diaISO) {
  const [a, m, d] = diaISO.split("-").map(Number);
  const w = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

/** Lista de días entre desde y hasta, ambos incluidos. */
export function diasEntre(desde, hasta) {
  const dias = [];
  for (let d = desde; d <= hasta; d = sumarDias(d, 1)) dias.push(d);
  return dias;
}

export function minutos(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function hhmm(min) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

/** Edad cumplida en una fecha de referencia. */
export function edad(fechaNacimiento, hoy = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento)) return null;
  const [a, m, d] = fechaNacimiento.split("-").map(Number);
  const p = partesEnZona(hoy);
  let anios = p.anio - a;
  if (p.mes < m || (p.mes === m && p.dia < d)) anios--;
  return anios;
}

// ---------- Formatos para la interfaz (español) ----------

const fmt = (opciones) => new Intl.DateTimeFormat("es-ES", { timeZone: ZONA, ...opciones });

const F_FECHA = fmt({ day: "numeric", month: "short", year: "numeric" });
const F_FECHA_LARGA = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const F_HORA = fmt({ hour: "2-digit", minute: "2-digit" });
const F_FECHA_HORA = fmt({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const F_DIA_CORTO = fmt({ weekday: "short", day: "numeric" });
const F_MES = fmt({ month: "long", year: "numeric" });

const aDate = (v) => (typeof v === "string" ? new Date(v) : v);

export const formatoFecha = (v) => F_FECHA.format(aDate(v));
export const formatoFechaLarga = (v) => F_FECHA_LARGA.format(aDate(v));
export const formatoHora = (v) => F_HORA.format(aDate(v));
export const formatoFechaHora = (v) => F_FECHA_HORA.format(aDate(v));
export const formatoDiaCorto = (v) => F_DIA_CORTO.format(aDate(v));
export const formatoMes = (v) => F_MES.format(aDate(v));

/** Fecha "YYYY-MM-DD" (sin hora) en formato legible. */
export function formatoDia(diaISO) {
  return formatoFecha(fechaLocal(diaISO, "12:00"));
}

/** "hace 5 min", "hace 2 h", "ayer"… */
export function haceCuanto(v, ahora = new Date()) {
  const seg = Math.round((ahora.getTime() - aDate(v).getTime()) / 1000);
  if (seg < 60) return "ahora mismo";
  const min = Math.round(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return "ayer";
  if (d < 30) return `hace ${d} días`;
  return formatoFecha(v);
}
