"use client";

import { useState } from "react";
import { ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { miCuenta } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Insignia, Tarjeta, cx } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Filtros, Paginacion, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { formatoFechaHora } from "@/dominio/fechas";
import { NOMBRE_ROL } from "@/dominio/roles";

/** «Quién ha accedido a mis datos» (Sprints 6 y 8), en lenguaje comprensible. */
export default function MisAccesos() {
  const d = useDatos("mis-accesos", miCuenta.accesos);
  const [filtro, setFiltro] = useState("otros");
  const [pagina, setPagina] = useState(1);

  return (
    <>
      <EncabezadoPagina
        titulo="Quién ha accedido a mis datos"
        subtitulo="Cada vez que alguien consulta o modifica tu información queda registrado. Nadie puede borrar este registro."
      />
      <Tarjeta sinRelleno>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => {
            const lista = x.accesos.filter((a) => (filtro === "todos" ? true : filtro === "otros" ? a.quien !== "Tú" : a.excepcional));
            const p = paginar(lista, pagina, 12);
            return (
              <>
                <div className="px-5 pt-4 pb-3">
                  <Filtros
                    etiqueta="Filtrar accesos"
                    valor={filtro}
                    cambiar={(v) => {
                      setFiltro(v);
                      setPagina(1);
                    }}
                    opciones={[
                      { valor: "otros", texto: "Otras personas" },
                      { valor: "excepcionales", texto: "Excepcionales", cuenta: x.accesos.filter((a) => a.excepcional).length },
                      { valor: "todos", texto: "Todo" },
                    ]}
                  />
                </div>
                {p.elementos.length === 0 ? (
                  <p className="border-t border-borde px-5 py-10 text-center text-sm text-tenue">
                    No hay accesos que mostrar con este filtro.
                  </p>
                ) : (
                  <ul className="divide-y divide-borde border-t border-borde">
                    {p.elementos.map((a) => (
                      <li key={a.id} className={cx("flex gap-3 px-5 py-4", a.excepcional && "bg-amber-50/50 dark:bg-amber-950/20")}>
                        <span
                          className={cx(
                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                            a.denegado
                              ? "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300"
                              : a.excepcional
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                                : "bg-superficie-2 text-tenue",
                          )}
                        >
                          {a.denegado ? (
                            <ShieldX className="size-4" />
                          ) : a.excepcional ? (
                            <ShieldAlert className="size-4" />
                          ) : (
                            <ShieldCheck className="size-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm">
                            <span className="font-semibold">{a.quien}</span>
                            {a.perfil !== "sistema" && a.quien !== "Tú" && <span className="text-tenue"> · {NOMBRE_ROL[a.perfil]}</span>}
                          </p>
                          <p className="text-sm text-suave">{a.que}</p>
                          {a.excepcional && a.motivo && (
                            <p className="mt-1.5 rounded-lg bg-superficie px-3 py-2 text-xs text-suave">
                              <span className="font-semibold text-texto">Motivo indicado: </span>
                              {a.motivo}
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-xs text-tenue tabular">{formatoFechaHora(a.fecha)}</p>
                          {a.excepcional && (
                            <div className="mt-1">
                              <Insignia tono="aviso">Excepcional</Insignia>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <Paginacion
                  pagina={p.pagina}
                  hayMas={p.hayMas}
                  texto={p.texto}
                  anterior={() => setPagina(p.pagina - 1)}
                  siguiente={() => setPagina(p.pagina + 1)}
                />
              </>
            );
          }}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
