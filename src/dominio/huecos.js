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
