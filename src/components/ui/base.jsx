"use client";

import { forwardRef, useId } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";

import { cx } from "@/lib/cx";
export { cx };

const VARIANTES = {
  primario:
    "text-white bg-gradient-to-b from-marca-500 to-marca-600 hover:from-marca-600 hover:to-marca-700 shadow-sm shadow-marca-900/10 border border-marca-600/40",
  secundario: "bg-superficie text-texto border border-borde hover:bg-superficie-2",
  fantasma: "text-suave hover:text-texto hover:bg-superficie-2",
  peligro: "bg-rose-600 text-white hover:bg-rose-700 border border-rose-700/40",
  suave: "bg-marca-50 text-marca-700 hover:bg-marca-100 dark:bg-marca-900/40 dark:text-marca-200 dark:hover:bg-marca-900/60",
};

const TAMANOS = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export const Boton = forwardRef(function Boton(
  { variante = "primario", tamano = "md", cargando, icono, className, children, disabled, type = "button", ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={cx(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-colors whitespace-nowrap",
        "disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer",
        VARIANTES[variante],
        TAMANOS[tamano],
        className,
      )}
      {...resto}
    >
      {cargando ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : icono}
      {children}
    </button>
  );
});

export function BotonEnlace({ href, variante = "primario", tamano = "md", icono, children, className }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-colors whitespace-nowrap",
        VARIANTES[variante],
        TAMANOS[tamano],
        className,
      )}
    >
      {icono}
      {children}
    </Link>
  );
}

// ---------- Campos de formulario ----------

const claseCampo =
  "w-full rounded-xl border bg-superficie px-3.5 text-sm text-texto placeholder:text-tenue transition-colors " +
  "focus:outline-none focus:ring-4 focus:ring-marca-500/15 focus:border-marca-500 disabled:bg-superficie-2 disabled:text-tenue";

function Envoltorio({ id, etiqueta, ayuda, error, obligatorio, children, className }) {
  return (
    <div className={cx("space-y-1.5", className)}>
      {etiqueta && (
        <label htmlFor={id} className="block text-[13px] font-medium text-texto">
          {etiqueta}
          {obligatorio && (
            <span className="text-rose-600" aria-hidden>
              {" "}
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="text-xs text-tenue">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

export const Campo = forwardRef(function Campo({ etiqueta, ayuda, error, contenedor, id, className, required, ...resto }, ref) {
  const auto = useId();
  const i = id ?? auto;
  return (
    <Envoltorio id={i} etiqueta={etiqueta} ayuda={ayuda} error={error} obligatorio={required} className={contenedor}>
      <input
        ref={ref}
        id={i}
        required={required}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${i}-error` : ayuda ? `${i}-ayuda` : undefined}
        className={cx(claseCampo, "h-10", error ? "border-rose-400" : "border-borde", className)}
        {...resto}
      />
    </Envoltorio>
  );
});

export const AreaTexto = forwardRef(function AreaTexto(
  { etiqueta, ayuda, error, contenedor, id, className, required, rows = 4, ...resto },
  ref,
) {
  const auto = useId();
  const i = id ?? auto;
  return (
    <Envoltorio id={i} etiqueta={etiqueta} ayuda={ayuda} error={error} obligatorio={required} className={contenedor}>
      <textarea
        ref={ref}
        id={i}
        rows={rows}
        required={required}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${i}-error` : ayuda ? `${i}-ayuda` : undefined}
        className={cx(claseCampo, "py-2.5 leading-relaxed", error ? "border-rose-400" : "border-borde", className)}
        {...resto}
      />
    </Envoltorio>
  );
});

export const Selector = forwardRef(function Selector(
  { etiqueta, ayuda, error, contenedor, id, className, required, opciones, vacio, ...resto },
  ref,
) {
  const auto = useId();
  const i = id ?? auto;
  return (
    <Envoltorio id={i} etiqueta={etiqueta} ayuda={ayuda} error={error} obligatorio={required} className={contenedor}>
      <select
        ref={ref}
        id={i}
        required={required}
        aria-invalid={!!error || undefined}
        className={cx(claseCampo, "h-10 pr-8", error ? "border-rose-400" : "border-borde", className)}
        {...resto}
      >
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </Envoltorio>
  );
});

export function Casilla({ etiqueta, descripcion, checked, onChange, disabled, error }) {
  const i = useId();
  return (
    <div>
      <label htmlFor={i} className="flex items-start gap-3 cursor-pointer select-none">
        <input
          id={i}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-4 rounded border-borde accent-marca-600"
        />
        <span>
          <span className="block text-sm text-texto">{etiqueta}</span>
          {descripcion && <span className="block text-xs text-tenue mt-0.5">{descripcion}</span>}
        </span>
      </label>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------- Superficies ----------

export function Tarjeta({ children, className, titulo, descripcion, acciones, sinRelleno }) {
  return (
    <section className={cx("rounded-2xl border border-borde bg-superficie", className)}>
      {(titulo || acciones) && (
        <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {titulo && <h2 className="text-[15px] font-semibold text-texto">{titulo}</h2>}
            {descripcion && <p className="text-xs text-tenue mt-0.5">{descripcion}</p>}
          </div>
          {acciones && <div className="flex shrink-0 items-center gap-2">{acciones}</div>}
        </header>
      )}
      <div className={cx(!sinRelleno && "px-5 pb-5", !titulo && !acciones && !sinRelleno && "pt-5")}>{children}</div>
    </section>
  );
}
const TONOS = {
  neutro: "bg-superficie-2 text-suave border-borde",
  marca: "bg-marca-50 text-marca-700 border-marca-200 dark:bg-marca-900/40 dark:text-marca-200 dark:border-marca-800",
  exito: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900",
  aviso: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900",
  peligro: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900",
  info: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900",
  violeta: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900",
};

export function Insignia({ tono = "neutro", children, punto }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        TONOS[tono],
      )}
    >
      {punto && <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden />}
      {children}
    </span>
  );
}

export function Aviso({ tono = "info", titulo, children, icono }) {
  return (
    <div role={tono === "peligro" ? "alert" : "status"} className={cx("flex gap-3 rounded-xl border px-4 py-3 text-sm", TONOS[tono])}>
      {icono && <span className="mt-0.5 shrink-0">{icono}</span>}
      <div className="min-w-0">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={cx(titulo && "mt-0.5", "opacity-90")}>{children}</div>}
      </div>
    </div>
  );
}

export function Avatar({ nombre, tamano = "md" }) {
  const iniciales = nombre
    .replace(/^(Dr|Dra|D|Dña)\.\s*/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const t = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-12 text-sm" }[tamano];
  return (
    <span
      aria-hidden
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-marca-400 to-marca-600 font-semibold text-white",
        t,
      )}
    >
      {iniciales || "·"}
    </span>
  );
}

export function Separador({ className }) {
  return <hr className={cx("border-borde", className)} />;
}

/** Lista de pares etiqueta/valor (fichas, detalles). */
export function Detalles({ filas }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {filas.map((f) => (
        <div key={f.etiqueta} className="min-w-0">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-tenue">{f.etiqueta}</dt>
          <dd className="mt-0.5 text-sm text-texto break-words">{f.valor || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
