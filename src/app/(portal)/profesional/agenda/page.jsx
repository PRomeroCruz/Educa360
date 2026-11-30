"use client";

import { useState } from "react";
import { citas as apiCitas } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { EstadoError } from "@/components/ui/estados";
import { Calendario, intervaloISO } from "@/components/calendario";
import { DetalleCita } from "@/components/detalle-cita";
import { diaLocal } from "@/dominio/fechas";

/** Agenda del profesional: día, semana y mes, con las citas coloreadas por estado. */
export default function Agenda() {
  const [vista, setVista] = useState("semana");
  const [ref, setRef] = useState(diaLocal(new Date()));
  const [abierta, setAbierta] = useState(null);
  const rango = intervaloISO(vista, ref);
  const d = useDatos(`agenda-${rango.desde}-${rango.hasta}`, () => apiCitas.listar(rango));

  return (
    <>
      <EncabezadoPagina titulo="Mi agenda" subtitulo="Pulsa una cita para ver el detalle o abrir el expediente." />
      {d.error ? (
        <EstadoError error={d.error} reintentar={d.recargar} />
      ) : (
        <Calendario
          citas={d.datos?.citas ?? []}
          cargando={d.cargando}
          vista={vista}
          referencia={ref}
          cambiarVista={setVista}
          cambiarReferencia={setRef}
          alPulsarCita={setAbierta}
          mostrar="paciente"
        />
      )}
      <DetalleCita cita={abierta} cerrar={() => setAbierta(null)} alCambiar={() => void d.recargar()} />
    </>
  );
}
