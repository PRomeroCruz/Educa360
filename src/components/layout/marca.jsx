import Link from "next/link";
import { cx } from "@/lib/cx";

/**
 * Símbolo de Educa360: un anillo abierto (la visión completa, "360") con la cruz
 * sanitaria dentro. El mismo dibujo está en src/app/icon.svg (favicon).
 */
export function Simbolo({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeLinecap="round">
      <circle cx="12" cy="12" r="7.5" strokeWidth="2" strokeDasharray="37.5 9.6" transform="rotate(-4 12 12)" />
      <circle cx="17.75" cy="6.2" r="1.25" fill="currentColor" stroke="none" opacity="0.75" />
      <path d="M12 8.6v6.8M8.6 12h6.8" strokeWidth="2.2" />
    </svg>
  );
}

export function Logo({ href = "/", claro, className }) {
  return (
    <Link
      href={href}
      className={cx("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}
      aria-label="Educa360, inicio"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-marca-600 shadow-sm shadow-marca-900/20">
        <Simbolo className="size-6 text-white" />
      </span>
      <span className={cx("text-[15px]", claro ? "text-white" : "text-texto")}>
        Educa<span className="text-marca-500">360</span>
      </span>
    </Link>
  );
}
