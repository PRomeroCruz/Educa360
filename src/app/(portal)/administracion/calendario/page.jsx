"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { catalogo as apiCatalogo, citas as apiCitas } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Selector } from "@/components/ui/base";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { EstadoError } from "@/components/ui/estados";
import { Calendario, intervaloISO } from "@/components/calendario";
import { DetalleCita } from "@/components/detalle-cita";
import { diaLocal } from "@/dominio/fechas";

/** Calendario de la clínica, filtrable por profesional. Pulsar un hueco vacío crea una cita. */
export default function CalendarioAdministracion() {
  const router = useRouter();
  const [vista, setVista] = useState("semana");
  const [ref, setRef] = useState(diaLocal(new Date()));
  const [profesionalId, setProfesionalId] = useState("");
  const [abierta, setAbierta] = useState(null);
  const cat = useDatos("catalogo", apiCatalogo.publico, { frescura: 300_000 });
  const rango = intervaloISO(vista, ref);
  const d = useDatos(`cal-${rango.desde}-${rango.hasta}-${profesionalId}`, () =>
    apiCitas.listar({ ...rango, profesionalId: profesionalId || undefined }),
  );

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario"
        subtitulo="Pulsa un hueco vacío para crear una cita ese día."
        acciones={
          <div className="w-64">
            <Selector
              aria-label="Profesional"
              value={profesionalId}
              onChange={(e) => setProfesionalId(e.target.value)}
              vacio="Todos los profesionales"
              opciones={(cat.datos?.profesionales ?? []).map((p) => ({ valor: p.id, texto: `${p.titulo} ${p.nombre} ${p.apellidos}` }))}
            />
          </div>
        }
      />
      {d.error ? (
        <EstadoError error={d.error} reintentar={d.recargar} />
      ) : (
        <Calendario
          citas={(d.datos?.citas ?? []).filter((c) => c.estado !== "cancelada")}
          cargando={d.cargando}
          vista={vista}
          referencia={ref}
          cambiarVista={setVista}
          cambiarReferencia={setRef}
          alPulsarCita={setAbierta}
          alPulsarDia={(dia) =>
            router.push(`/administracion/citas/nueva?fecha=${dia}${profesionalId ? `&profesional=${profesionalId}` : ""}`)
          }
          mostrar="paciente"
        />
      )}
      <DetalleCita cita={abierta} cerrar={() => setAbierta(null)} alCambiar={() => void d.recargar()} catalogo={cat.datos} />
    </>
  );
}
