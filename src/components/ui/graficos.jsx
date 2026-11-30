"use client";

import { useId, useState } from "react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { cx } from "./base";

/** Tarjeta de métrica: icono, etiqueta en mayúsculas, cifra y comparación. */
export function Metrica({ etiqueta, valor, icono, variacion, detalle, tono = "marca" }) {
  const colorIcono = {
    marca: "text-marca-600 dark:text-marca-300",
    exito: "text-emerald-600 dark:text-emerald-400",
    aviso: "text-amber-600 dark:text-amber-400",
    peligro: "text-rose-600 dark:text-rose-400",
    info: "text-sky-600 dark:text-sky-400",
  }[tono];
  return (
    <div className="rounded-2xl border border-borde bg-superficie p-4">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-tenue">
        {icono && <span className={cx("[&>svg]:size-3.5", colorIcono)}>{icono}</span>}
        {etiqueta}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-texto tabular">{valor}</div>
      {(variacion !== undefined && variacion !== null) || detalle ? (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-tenue">
          {variacion !== undefined && variacion !== null && (
            <span
              className={cx(
                "inline-flex items-center gap-0.5 font-semibold tabular",
                variacion > 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : variacion < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-tenue",
              )}
            >
              {variacion > 0 ? (
                <TrendingUp className="size-3" />
              ) : variacion < 0 ? (
                <TrendingDown className="size-3" />
              ) : (
                <Minus className="size-3" />
              )}
              {variacion > 0 ? "+" : ""}
              {variacion}%
            </span>
          )}
          {detalle}
        </div>
      ) : null}
    </div>
  );
}

/** Gráfico de área con línea suave, eje Y discreto y tooltip al pasar. */
export function GraficoArea({ puntos, alto = 180, unidad = "" }) {
  const idGrad = useId();
  const [activo, setActivo] = useState(null);
  const ancho = 600;
  const margen = { izq: 28, der: 8, arr: 10, aba: 22 };
  const max = Math.max(1, ...puntos.map((p) => p.valor));
  const techo = Math.ceil(max * 1.15);
  const w = ancho - margen.izq - margen.der;
  const h = alto - margen.arr - margen.aba;
  const x = (i) => margen.izq + (puntos.length <= 1 ? w / 2 : (i * w) / (puntos.length - 1));
  const y = (v) => margen.arr + h - (v / techo) * h;
  const linea = puntos.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  const area = `${linea} L${x(puntos.length - 1)},${margen.arr + h} L${x(0)},${margen.arr + h} Z`;
  const marcas = [0, Math.round(techo / 2), techo];

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${ancho} ${alto}`}
        className="w-full"
        role="img"
        aria-label={puntos.map((p) => `${p.etiqueta}: ${p.valor}`).join(", ")}
      >
        <defs>
          <linearGradient id={idGrad} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-marca-400)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--color-marca-400)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {marcas.map((m) => (
          <g key={m}>
            <line x1={margen.izq} x2={ancho - margen.der} y1={y(m)} y2={y(m)} stroke="var(--borde)" strokeDasharray="3 4" />
            <text x={margen.izq - 6} y={y(m) + 3} textAnchor="end" className="fill-[var(--tenue)] text-[10px] tabular">
              {m}
            </text>
          </g>
        ))}
        {puntos.length > 0 && (
          <>
            <path d={area} fill={`url(#${idGrad})`} />
            <path d={linea} fill="none" stroke="var(--color-marca-500)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
        {puntos.map((p, i) => (
          <g key={p.etiqueta} onMouseEnter={() => setActivo(i)} onMouseLeave={() => setActivo(null)}>
            <rect
              x={x(i) - w / Math.max(2, puntos.length * 2)}
              y={margen.arr}
              width={w / Math.max(1, puntos.length)}
              height={h}
              fill="transparent"
            />
            {activo === i && <line x1={x(i)} x2={x(i)} y1={margen.arr} y2={margen.arr + h} stroke="var(--borde)" />}
            <circle
              cx={x(i)}
              cy={y(p.valor)}
              r={activo === i ? 4 : 0}
              fill="var(--color-marca-500)"
              stroke="var(--superficie)"
              strokeWidth="2"
            />
            <text x={x(i)} y={alto - 6} textAnchor="middle" className="fill-[var(--tenue)] text-[10px]">
              {p.etiqueta}
            </text>
          </g>
        ))}
      </svg>
      {activo !== null && puntos[activo] && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg border border-borde bg-superficie px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: `${(x(activo) / ancho) * 100}%`, top: 0 }}
        >
          <span className="text-tenue">{puntos[activo].etiqueta}</span>{" "}
          <span className="font-semibold text-texto tabular">
            {puntos[activo].valor}
            {unidad}
          </span>
        </div>
      )}
    </figure>
  );
}

/** Barras horizontales con etiqueta y valor (repartos por categoría). */
export function BarrasHorizontales({ datos, colores }) {
  const total = datos.reduce((s, d) => s + d.valor, 0) || 1;
  const paleta = colores ?? ["bg-marca-500", "bg-sky-500", "bg-amber-500", "bg-violet-500", "bg-rose-500", "bg-emerald-500"];
  return (
    <ul className="space-y-3">
      {datos.map((d, i) => (
        <li key={d.etiqueta}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-suave">{d.etiqueta}</span>
            <span className="font-semibold text-texto tabular">
              {d.valor} <span className="font-normal text-tenue">({Math.round((d.valor / total) * 100)}%)</span>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-superficie-2">
            <div className={cx("h-full rounded-full", paleta[i % paleta.length])} style={{ width: `${(d.valor / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Barras verticales simples (actividad por día). */
export function BarrasVerticales({ datos, alto = 140 }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div
      className="flex items-end gap-2"
      style={{ height: alto }}
      role="img"
      aria-label={datos.map((d) => `${d.etiqueta}: ${d.valor}`).join(", ")}
    >
      {datos.map((d) => (
        <div key={d.etiqueta} className="group flex flex-1 flex-col items-center gap-1.5">
          <span className="text-[10px] font-semibold text-suave tabular opacity-0 transition-opacity group-hover:opacity-100">
            {d.valor}
          </span>
          <div
            className="w-full max-w-10 rounded-md bg-gradient-to-t from-marca-500 to-marca-300 transition-all"
            style={{ height: `${Math.max(3, (d.valor / max) * (alto - 36))}px` }}
          />
          <span className="text-[10px] text-tenue">{d.etiqueta}</span>
        </div>
      ))}
    </div>
  );
}
