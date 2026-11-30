import { diaSemana, diasEntre, fechaLocal, hhmm, minutos } from "./fechas.js";

/** ¿Este bloqueo afecta a este profesional en esta sede? */
export function bloqueoAfecta(b, profesionalId, sedeId) {
  if (b.alcance === "global") return true;
  if (b.alcance === "sede") return b.sedeId === sedeId;
  return b.profesionalId === profesionalId && (!b.sedeId || b.sedeId === sedeId);
}

/** ¿El bloqueo cubre el tramo [iniMin, finMin) del día `dia`? */
export function bloqueoCubre(b, dia, iniMin, finMin) {
  if (dia < b.desde || dia > b.hasta) return false;
  if (!b.horaInicio || !b.horaFin) return true; // día completo
  return iniMin < minutos(b.horaFin) && finMin > minutos(b.horaInicio);
}

export function calcularHuecos(p) {
  const ahora = p.ahora ?? new Date();
  const limite = ahora.getTime() + (p.antelacionMin ?? 60) * 60_000;
  const ocupadas = p.citas.map((c) => [new Date(c.inicio).getTime(), new Date(c.fin).getTime()]);
  const agendas = p.agendas.filter((a) => a.activa && a.profesionalId === p.profesionalId && (!p.sedeId || a.sedeId === p.sedeId));

  const huecos = [];
  for (const dia of diasEntre(p.desde, p.hasta)) {
    const dSemana = diaSemana(dia);
    for (const a of agendas.filter((x) => x.diaSemana === dSemana)) {
      const bloqueos = p.bloqueos.filter((b) => bloqueoAfecta(b, p.profesionalId, a.sedeId));
      for (let t = minutos(a.inicio); t + a.duracionMin <= minutos(a.fin); t += a.duracionMin) {
        if (bloqueos.some((b) => bloqueoCubre(b, dia, t, t + a.duracionMin))) continue;
        const ini = fechaLocal(dia, hhmm(t));
        const fin = fechaLocal(dia, hhmm(t + a.duracionMin));
        if (ini.getTime() < limite) continue;
        const choca = ocupadas.some(([oi, of]) => ini.getTime() < of && fin.getTime() > oi);
        if (choca) continue;
        huecos.push({ inicio: ini.toISOString(), fin: fin.toISOString(), sedeId: a.sedeId });
      }
    }
  }
  return huecos.sort((x, y) => x.inicio.localeCompare(y.inicio));
}

/**
 * ¿Se solapan dos franjas de plantilla del mismo profesional? (Sprint 7: ni siquiera
 * entre sedes distintas: no puede estar en dos sitios a la vez).
 */
export function franjasSeSolapan(a, b) {
  return a.diaSemana === b.diaSemana && minutos(a.inicio) < minutos(b.fin) && minutos(b.inicio) < minutos(a.fin);
}

/** Identificador del cerrojo de un hueco: un documento por profesional y minuto de inicio. */
export function idCerrojo(profesionalId, inicioISO) {
  return `${profesionalId}_${inicioISO.slice(0, 16).replace(/[-:T]/g, "")}`;
}

/**
 * Reparte en columnas las citas que se solapan en la vista de semana, como en
 * Google Calendar: cada grupo de citas que se pisan comparte el ancho del día.
 * Se usa la altura que ocupa la tarjeta en pantalla (mínimo 22 px), no solo la
 * duración, para que las citas cortas tampoco se monten unas sobre otras.
 * @param {{id: string, ini: number, fin: number}[]} eventos minutos del día
 * @returns {Map<string, {col: number, cols: number}>}
 */
export function repartirColumnas(eventos) {
  const orden = [...eventos].sort((a, b) => a.ini - b.ini || b.fin - a.fin);
  const salida = new Map();
  let grupo = [];
  let finGrupo = -1;
  const cerrar = () => {
    const cols = Math.max(1, ...grupo.map((g) => g.col + 1));
    for (const g of grupo) salida.set(g.id, { col: g.col, cols });
    grupo = [];
  };
  for (const e of orden) {
    if (grupo.length && e.ini >= finGrupo) cerrar();
    // Primera columna libre: la de una cita del grupo que ya haya terminado.
    const ocupadas = new Set(grupo.filter((g) => g.fin > e.ini).map((g) => g.col));
    let col = 0;
    while (ocupadas.has(col)) col++;
    grupo.push({ ...e, col });
    finGrupo = Math.max(finGrupo, e.fin);
  }
  if (grupo.length) cerrar();
  return salida;
}
