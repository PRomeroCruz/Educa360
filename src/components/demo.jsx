"use client";

import { useState } from "react";
import { Check, Copy, FlaskConical } from "lucide-react";
import { CONTRASENA_DEMO, CUENTAS_DEMO, MODO_DEMO } from "@/lib/demo";

/** Franja fija en todas las páginas de la demo pública. */
export function AvisoDemo() {
  if (!MODO_DEMO) return null;
  return (
    <div role="note" className="relative z-50 bg-amber-400 print:hidden px-4 py-1.5 text-center text-xs font-medium text-amber-950">
      <FlaskConical className="mr-1.5 inline size-3.5 align-[-2px]" aria-hidden />
      Demostración con datos inventados. No introduzcas datos personales ni de salud reales.
    </div>
  );
}

/** Cuentas de prueba en la pantalla de acceso; al pulsar una se rellena el formulario. */
export function CuentasDemo({ elegir }) {
  const [copiada, setCopiada] = useState(null);
  if (!MODO_DEMO) return null;
  return (
    <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-800 dark:bg-amber-950/30">
      <p className="font-semibold text-amber-900 dark:text-amber-200">Cuentas de demostración</p>
      <p className="mt-0.5 text-xs text-amber-900/80 dark:text-amber-200/80">
        Contraseña de todas: <code className="font-mono font-semibold">{CONTRASENA_DEMO}</code>. Pulsa una para rellenar el acceso.
      </p>
      <ul className="mt-3 grid gap-1.5">
        {CUENTAS_DEMO.map((c) => (
          <li key={c.email}>
            <button
              type="button"
              onClick={() => {
                elegir?.(c.email, CONTRASENA_DEMO);
                navigator.clipboard?.writeText(c.email).catch(() => undefined);
                setCopiada(c.email);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-lg bg-white/70 px-3 py-2 text-left hover:bg-white dark:bg-black/20 dark:hover:bg-black/30"
            >
              <span>
                <span className="block text-[13px] font-medium text-texto">{c.perfil}</span>
                <span className="block font-mono text-xs text-tenue">{c.email}</span>
              </span>
              {copiada === c.email ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4 text-tenue" aria-hidden />}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-amber-900/70 dark:text-amber-200/70">
        Profesional y alumno piden un código de verificación: en la demo se muestra en pantalla.
      </p>
    </div>
  );
}
