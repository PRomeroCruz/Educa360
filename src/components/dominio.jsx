"use client";

import { Insignia } from "@/components/ui/base";

export const TEXTO_CITA = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  atendida: "Atendida",
  no_presentado: "No presentado",
  cancelada: "Cancelada",
};

const TONO_CITA = {
  pendiente: "aviso",
  confirmada: "marca",
  atendida: "exito",
  no_presentado: "peligro",
  cancelada: "neutro",
};

export function InsigniaCita({ estado }) {
  return (
    <Insignia tono={TONO_CITA[estado]} punto>
      {TEXTO_CITA[estado]}
    </Insignia>
  );
}

/** Colores del calendario por estado (fondo, borde y texto). */
export const COLOR_CITA = {
  pendiente: "bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-200",
  confirmada: "bg-marca-50 border-marca-300 text-marca-900 dark:bg-marca-900/50 dark:border-marca-700 dark:text-marca-100",
  atendida: "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200",
  no_presentado: "bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200",
  cancelada: "bg-superficie-2 border-borde text-tenue line-through",
};

export const TEXTO_SOLICITUD = {
  solicitada: "Solicitada",
  en_curso: "En curso",
  con_resultado: "Con resultado",
  informada: "Informada",
};

const TONO_SOLICITUD = { solicitada: "aviso", en_curso: "info", con_resultado: "violeta", informada: "exito" };

export function InsigniaSolicitud({ estado }) {
  return (
    <Insignia tono={TONO_SOLICITUD[estado]} punto>
      {TEXTO_SOLICITUD[estado]}
    </Insignia>
  );
}
