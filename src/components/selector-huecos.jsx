"use client";

import { useMemo, useState } from "react";
import { CalendarX2, ChevronLeft, ChevronRight } from "lucide-react";
import { citas as apiCitas } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { cx } from "@/components/ui/base";
import { ConEstados, Esqueleto } from "@/components/ui/estados";
import { diaLocal, diasEntre, formatoDiaCorto, formatoHora, sumarDias, fechaLocal } from "@/dominio/fechas";

/** Muestra los huecos libres de una semana y deja elegir uno. */
export function SelectorHuecos({ profesionalId, sedes, sedeId, elegido, elegir, inicial }) {
  const hoy = diaLocal(new Date());
  const [desde, setDesde] = useState(inicial && inicial >= hoy ? inicial : hoy);
  const hasta = sumarDias(desde, 6);
  const d = useDatos(`${profesionalId}-${sedeId}-${desde}`, () => apiCitas.huecos(profesionalId, desde, hasta, sedeId));

  const porDia = useMemo(() => {
    const m = new Map();
    for (const h of d.datos?.huecos ?? []) {
      const dia = diaLocal(new Date(h.inicio));
      m.set(dia, [...(m.get(dia) ?? []), h]);
    }
    return m;
  }, [d.datos]);
  const nombreSede = (id) => sedes.find((s) => s.id === id)?.nombre ?? "";

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={() => setDesde(sumarDias(desde, -7) < hoy ? hoy : sumarDias(desde, -7))}
          disabled={desde <= hoy}
          className="rounded-lg p-1.5 text-suave hover:bg-superficie-2 disabled:opacity-40"
          aria-label="Semana anterior"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-sm font-medium" aria-live="polite">
          {formatoDiaCorto(fechaLocal(desde, "12:00"))} – {formatoDiaCorto(fechaLocal(hasta, "12:00"))}
        </p>
        <button
          onClick={() => setDesde(sumarDias(desde, 7))}
          className="rounded-lg p-1.5 text-suave hover:bg-superficie-2"
          aria-label="Semana siguiente"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-48 w-full rounded-xl" />}
      >
        {(x) =>
          x.huecos.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-borde py-10 text-center">
              <CalendarX2 className="mb-2 size-5 text-tenue" aria-hidden />
              <p className="text-sm font-medium">No hay huecos libres esta semana</p>
              <button
                onClick={() => setDesde(sumarDias(desde, 7))}
                className="mt-2 text-xs font-semibold text-marca-600 hover:underline dark:text-marca-300"
              >
                Ver la semana siguiente
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {diasEntre(desde, hasta)
                .filter((dia) => porDia.has(dia))
                .map((dia) => (
                  <div key={dia}>
                    <p className="mb-1.5 text-xs font-semibold capitalize text-suave">{formatoDiaCorto(fechaLocal(dia, "12:00"))}</p>
                    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Horas libres del ${dia}`}>
                      {porDia.get(dia).map((h) => {
                        const activo = elegido?.inicio === h.inicio && elegido.sedeId === h.sedeId;
                        return (
                          <button
                            key={h.inicio + h.sedeId}
                            role="radio"
                            aria-checked={activo}
                            onClick={() => elegir(h)}
                            title={nombreSede(h.sedeId)}
                            className={cx(
                              "h-9 rounded-lg border px-3 text-sm font-medium tabular transition-colors",
                              activo
                                ? "border-marca-500 bg-marca-500 text-white"
                                : "border-borde bg-superficie hover:border-marca-300 hover:bg-marca-50 dark:hover:bg-marca-900/30",
                            )}
                          >
                            {formatoHora(h.inicio)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>
          )
        }
      </ConEstados>
    </div>
  );
}
