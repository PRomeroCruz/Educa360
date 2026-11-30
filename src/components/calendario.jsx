"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Boton, cx } from "@/components/ui/base";
import { COLOR_CITA, TEXTO_CITA } from "@/components/dominio";
import { repartirColumnas } from "@/dominio/huecos";
import { diaLocal, diaSemana, diasEntre, fechaLocal, formatoMes, partesEnZona, sumarDias } from "@/dominio/fechas";

const HORA_INI = 8;
const HORA_FIN = 21;
const ALTO_HORA = 56;
const DIAS_CORTOS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/** Rango de días (YYYY-MM-DD, ambos incluidos) que muestra una vista. */
export function rangoVista(vista, ref) {
  if (vista === "dia") return { desde: ref, hasta: ref };
  if (vista === "semana") {
    const lunes = sumarDias(ref, 1 - diaSemana(ref));
    return { desde: lunes, hasta: sumarDias(lunes, 6) };
  }
  const primero = `${ref.slice(0, 7)}-01`;
  const desde = sumarDias(primero, 1 - diaSemana(primero));
  return { desde, hasta: sumarDias(desde, 41) };
}

export function moverReferencia(vista, ref, sentido) {
  if (vista === "dia") return sumarDias(ref, sentido);
  if (vista === "semana") return sumarDias(ref, 7 * sentido);
  const [a, m] = ref.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + sentido, 1));
  return d.toISOString().slice(0, 10);
}

function tituloVista(vista, ref) {
  if (vista === "mes") return formatoMes(fechaLocal(ref, "12:00"));
  const { desde, hasta } = rangoVista(vista, ref);
  const f = (d, opts) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", ...opts }).format(fechaLocal(d, "12:00"));
  if (vista === "dia") return f(ref, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return `${f(desde, { day: "numeric", month: "short" })} – ${f(hasta, { day: "numeric", month: "short", year: "numeric" })}`;
}

const minutosDelDia = (iso) => {
  const p = partesEnZona(new Date(iso));
  return p.hora * 60 + p.minuto;
};

export function Calendario({
  citas,
  vista,
  referencia,
  cambiarVista,
  cambiarReferencia,
  alPulsarCita,
  alPulsarDia,
  mostrar = "paciente",
  cargando,
}) {
  const hoy = diaLocal(new Date());
  const { desde, hasta } = rangoVista(vista, referencia);
  const dias = diasEntre(desde, hasta);
  const porDia = useMemo(() => {
    const m = new Map();
    for (const c of citas) {
      const d = diaLocal(new Date(c.inicio));
      m.set(d, [...(m.get(d) ?? []), c]);
    }
    for (const l of m.values()) l.sort((a, b) => a.inicio.localeCompare(b.inicio));
    return m;
  }, [citas]);

  const etiqueta = (c) => (mostrar === "paciente" ? c.pacienteNombre : c.profesionalNombre) ?? "";

  return (
    <div className="rounded-2xl border border-borde bg-superficie">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde px-4 py-3">
        <div className="flex items-center gap-2">
          <Boton variante="secundario" tamano="sm" onClick={() => cambiarReferencia(hoy)}>
            Hoy
          </Boton>
          <div className="flex">
            <button
              onClick={() => cambiarReferencia(moverReferencia(vista, referencia, -1))}
              className="rounded-lg p-1.5 text-suave hover:bg-superficie-2"
              aria-label="Periodo anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => cambiarReferencia(moverReferencia(vista, referencia, 1))}
              className="rounded-lg p-1.5 text-suave hover:bg-superficie-2"
              aria-label="Periodo siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <h2 className="text-sm font-semibold capitalize" aria-live="polite">
            {tituloVista(vista, referencia)}
          </h2>
          {cargando && <span className="text-xs text-tenue">Cargando…</span>}
        </div>
        <div role="group" aria-label="Vista del calendario" className="flex rounded-xl border border-borde p-0.5">
          {["dia", "semana", "mes"].map((v) => (
            <button
              key={v}
              aria-pressed={vista === v}
              onClick={() => cambiarVista(v)}
              className={cx(
                "h-7 rounded-lg px-3 text-xs font-semibold capitalize transition-colors",
                vista === v ? "bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-200" : "text-tenue hover:text-texto",
              )}
            >
              {v === "dia" ? "Día" : v}
            </button>
          ))}
        </div>
      </div>

      {vista === "mes" ? (
        <div className="grid grid-cols-7">
          {DIAS_CORTOS.map((d) => (
            <div key={d} className="border-b border-borde py-2 text-center text-[11px] font-semibold uppercase text-tenue">
              {d}
            </div>
          ))}
          {dias.map((d) => {
            const lista = porDia.get(d) ?? [];
            const fuera = d.slice(0, 7) !== referencia.slice(0, 7);
            return (
              <div
                key={d}
                className={cx("min-h-24 border-b border-r border-borde p-1.5 [&:nth-child(7n)]:border-r-0", fuera && "bg-superficie-2/40")}
              >
                <button
                  onClick={() => (alPulsarDia ? alPulsarDia(d) : (cambiarReferencia(d), cambiarVista("dia")))}
                  className={cx(
                    "mb-1 flex size-6 items-center justify-center rounded-full text-xs tabular hover:bg-superficie-2",
                    d === hoy ? "bg-marca-500 font-semibold text-white hover:bg-marca-600" : fuera ? "text-tenue" : "text-texto",
                  )}
                  aria-label={`Ver el ${d}`}
                >
                  {Number(d.slice(8))}
                </button>
                <div className="space-y-0.5">
                  {lista.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      onClick={() => alPulsarCita(c)}
                      className={cx("block w-full truncate rounded border-l-2 px-1.5 py-0.5 text-left text-[11px]", COLOR_CITA[c.estado])}
                    >
                      <span className="tabular">
                        {new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(
                          new Date(c.inicio),
                        )}
                      </span>{" "}
                      {etiqueta(c)}
                    </button>
                  ))}
                  {lista.length > 3 && (
                    <button
                      onClick={() => (cambiarReferencia(d), cambiarVista("dia"))}
                      className="px-1.5 text-[11px] font-semibold text-tenue hover:text-texto"
                    >
                      +{lista.length - 3} más
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className={cx("grid", vista === "semana" ? "min-w-[760px] grid-cols-[56px_repeat(7,1fr)]" : "grid-cols-[56px_1fr]")}>
            <div className="border-b border-borde" />
            {dias.map((d) => (
              <div key={d} className="border-b border-l border-borde py-2 text-center">
                <p className="text-[11px] font-semibold uppercase text-tenue">{DIAS_CORTOS[diaSemana(d) - 1]}</p>
                <p
                  className={cx(
                    "mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular",
                    d === hoy && "bg-marca-500 text-white",
                  )}
                >
                  {Number(d.slice(8))}
                </p>
              </div>
            ))}
            <div className="relative">
              {Array.from({ length: HORA_FIN - HORA_INI }).map((_, i) => (
                <div key={i} style={{ height: ALTO_HORA }} className="pr-2 text-right text-[10px] text-tenue tabular">
                  <span className="relative -top-1.5">{String(HORA_INI + i).padStart(2, "0")}:00</span>
                </div>
              ))}
            </div>
            {dias.map((d) => (
              <div key={d} className="relative border-l border-borde" style={{ height: (HORA_FIN - HORA_INI) * ALTO_HORA }}>
                {Array.from({ length: HORA_FIN - HORA_INI }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    tabIndex={alPulsarDia ? 0 : -1}
                    disabled={!alPulsarDia}
                    onClick={() => alPulsarDia?.(d, `${String(HORA_INI + i).padStart(2, "0")}:00`)}
                    aria-label={alPulsarDia ? `Nueva cita el ${d} a las ${HORA_INI + i}:00` : undefined}
                    style={{ height: ALTO_HORA }}
                    className={cx(
                      "block w-full border-b border-dashed border-borde/70",
                      alPulsarDia && "hover:bg-marca-50/50 dark:hover:bg-marca-900/20",
                    )}
                  />
                ))}
                {d === hoy &&
                  (() => {
                    const m = minutosDelDia(new Date().toISOString());
                    if (m < HORA_INI * 60 || m > HORA_FIN * 60) return null;
                    return (
                      <div
                        className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-rose-500"
                        style={{ top: ((m - HORA_INI * 60) / 60) * ALTO_HORA }}
                        aria-hidden
                      />
                    );
                  })()}
                {(() => {
                  const delDia = (porDia.get(d) ?? []).filter((c) => {
                    const ini = minutosDelDia(c.inicio);
                    return ini >= HORA_INI * 60 && ini < HORA_FIN * 60;
                  });
                  // Minutos que ocupa cada tarjeta en pantalla (al menos 22 px de alto).
                  const minMin = (24 / ALTO_HORA) * 60;
                  const columnas = repartirColumnas(
                    delDia.map((c) => {
                      const ini = minutosDelDia(c.inicio);
                      return { id: c.id, ini, fin: Math.max(minutosDelDia(c.fin), ini + minMin) };
                    }),
                  );
                  return delDia.map((c) => {
                  const ini = minutosDelDia(c.inicio);
                  const fin = minutosDelDia(c.fin);
                  const top = ((ini - HORA_INI * 60) / 60) * ALTO_HORA;
                  const alto = Math.max(22, ((fin - ini) / 60) * ALTO_HORA - 2);
                  const { col, cols } = columnas.get(c.id) ?? { col: 0, cols: 1 };
                  const estrecha = cols > 2;
                  return (
                    <button
                      key={c.id}
                      onClick={() => alPulsarCita(c)}
                      style={{
                        top,
                        height: alto,
                        left: `calc(${(col * 100) / cols}% + 2px)`,
                        width: `calc(${100 / cols}% - 4px)`,
                      }}
                      title={`${etiqueta(c)} · ${c.servicioNombre ?? ""}`}
                      className={cx(
                        "absolute z-20 overflow-hidden rounded-lg border-l-[3px] py-1 text-left leading-tight shadow-sm hover:z-30 hover:shadow-md",
                        estrecha ? "px-1 text-[10px]" : "px-2 text-[11px]",
                        COLOR_CITA[c.estado],
                      )}
                      aria-label={`${etiqueta(c)}, ${TEXTO_CITA[c.estado]}`}
                    >
                      <span className="font-semibold tabular">
                        {new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(
                          new Date(c.inicio),
                        )}
                      </span>{" "}
                      {!estrecha && <span className="font-medium">{etiqueta(c)}</span>}
                      {estrecha && <span className="block truncate">{etiqueta(c)}</span>}
                      {alto > 34 && !estrecha && <span className="block truncate opacity-80">{c.servicioNombre}</span>}
                    </button>
                  );
                  });
                })()}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-borde px-4 py-2.5">
        {Object.keys(TEXTO_CITA).map((e) => (
          <span key={e} className="inline-flex items-center gap-1.5 text-[11px] text-tenue">
            <span className={cx("size-2.5 rounded-sm border-l-2", COLOR_CITA[e])} aria-hidden />
            {TEXTO_CITA[e]}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Intervalo ISO [desde, hasta) para pedir a la API las citas de una vista. */
export function intervaloISO(vista, ref) {
  const { desde, hasta } = rangoVista(vista, ref);
  return { desde: fechaLocal(desde, "00:00").toISOString(), hasta: fechaLocal(sumarDias(hasta, 1), "00:00").toISOString() };
}
