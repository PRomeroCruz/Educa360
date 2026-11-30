"use client";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Boton, cx } from "./base";

export function Tabla({ columnas, filas, claveFila, alPulsar, etiqueta }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" aria-label={etiqueta}>
        <thead>
          <tr className="border-y border-borde bg-superficie-2/60">
            {columnas.map((c) => (
              <th
                key={c.clave}
                scope="col"
                className={cx(
                  "px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-tenue whitespace-nowrap",
                  c.secundaria && "hidden md:table-cell",
                  c.className,
                )}
              >
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {filas.map((f) => (
            <tr
              key={claveFila(f)}
              onClick={alPulsar ? () => alPulsar(f) : undefined}
              onKeyDown={
                alPulsar
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        alPulsar(f);
                      }
                    }
                  : undefined
              }
              tabIndex={alPulsar ? 0 : undefined}
              className={cx("transition-colors", alPulsar && "cursor-pointer hover:bg-superficie-2/70 focus-visible:bg-superficie-2")}
            >
              {columnas.map((c) => (
                <td key={c.clave} className={cx("px-5 py-3 align-middle text-texto", c.secundaria && "hidden md:table-cell", c.className)}>
                  {c.celda(f)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Paginacion({ pagina, hayMas, anterior, siguiente, texto }) {
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3 border-t border-borde px-5 py-3">
      <p className="text-xs text-tenue tabular">{texto ?? `Página ${pagina}`}</p>
      <div className="flex gap-2">
        <Boton variante="secundario" tamano="sm" disabled={pagina <= 1} onClick={anterior} icono={<ChevronLeft className="size-3.5" />}>
          Anterior
        </Boton>
        <Boton variante="secundario" tamano="sm" disabled={!hayMas} onClick={siguiente}>
          Siguiente
          <ChevronRight className="size-3.5" />
        </Boton>
      </div>
    </nav>
  );
}

/** Paginación en cliente de una lista ya cargada. */
export function paginar(lista, pagina, porPagina = 10) {
  const total = lista.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const actual = Math.min(Math.max(1, pagina), paginas);
  return {
    elementos: lista.slice((actual - 1) * porPagina, actual * porPagina),
    pagina: actual,
    paginas,
    hayMas: actual < paginas,
    texto: total ? `${(actual - 1) * porPagina + 1}–${Math.min(actual * porPagina, total)} de ${total}` : "Sin resultados",
  };
}

export function Buscador({ valor, cambiar, placeholder = "Buscar…", etiqueta = "Buscar", className }) {
  return (
    <div className={cx("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tenue" aria-hidden />
      <input
        type="search"
        value={valor}
        onChange={(e) => cambiar(e.target.value)}
        placeholder={placeholder}
        aria-label={etiqueta}
        className="h-9 w-full rounded-xl border border-borde bg-superficie pl-9 pr-3 text-sm text-texto placeholder:text-tenue focus:outline-none focus:ring-4 focus:ring-marca-500/15 focus:border-marca-500"
      />
    </div>
  );
}

/** Botones de filtro tipo "pastilla". */
export function Filtros({ opciones, valor, cambiar, etiqueta }) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-1.5">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          onClick={() => cambiar(o.valor)}
          className={cx(
            "h-8 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer",
            o.valor === valor
              ? "border-marca-500 bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-200"
              : "border-borde bg-superficie text-suave hover:bg-superficie-2",
          )}
        >
          {o.texto}
          {o.cuenta !== undefined && <span className="ml-1.5 tabular opacity-70">{o.cuenta}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pestanas({ pestanas, activa, cambiar }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-borde [scrollbar-width:none]">
      {pestanas.map((p) => (
        <button
          key={p.valor}
          role="tab"
          type="button"
          aria-selected={p.valor === activa}
          onClick={() => cambiar(p.valor)}
          onKeyDown={(e) => {
            const i = pestanas.findIndex((x) => x.valor === activa);
            if (e.key === "ArrowRight") cambiar(pestanas[(i + 1) % pestanas.length].valor);
            if (e.key === "ArrowLeft") cambiar(pestanas[(i - 1 + pestanas.length) % pestanas.length].valor);
          }}
          tabIndex={p.valor === activa ? 0 : -1}
          className={cx(
            "relative -mb-px whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors cursor-pointer",
            p.valor === activa ? "border-marca-500 text-texto" : "border-transparent text-tenue hover:text-texto",
          )}
        >
          {p.texto}
          {p.cuenta !== undefined && (
            <span className="ml-1.5 rounded-md bg-superficie-2 px-1.5 py-0.5 text-[11px] tabular text-suave">{p.cuenta}</span>
          )}
        </button>
      ))}
    </div>
  );
}
