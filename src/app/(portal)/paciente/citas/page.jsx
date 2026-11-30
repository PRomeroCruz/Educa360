"use client";

import { useState } from "react";
import { CalendarPlus, MapPin, Stethoscope } from "lucide-react";
import { citas as apiCitas, catalogo as apiCatalogo } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { BotonEnlace, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla, Vacio } from "@/components/ui/estados";
import { Pestanas } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { InsigniaCita } from "@/components/dominio";
import { DetalleCita } from "@/components/detalle-cita";
import { formatoHora, partesEnZona } from "@/dominio/fechas";

const MES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

function FilaCita({ c, abrir }) {
  const p = partesEnZona(new Date(c.inicio));
  return (
    <li>
      <button onClick={abrir} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-superficie-2/60">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border border-borde bg-superficie-2">
          <span className="text-[10px] font-semibold text-tenue">{MES[p.mes - 1]}</span>
          <span className="text-lg font-semibold leading-none tabular">{p.dia}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {formatoHora(c.inicio)} · {c.servicioNombre}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-tenue">
            <Stethoscope className="size-3.5 shrink-0" aria-hidden /> {c.profesionalNombre}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-tenue">
            <MapPin className="size-3.5 shrink-0" aria-hidden /> {c.sedeNombre}
          </p>
        </div>
        <InsigniaCita estado={c.estado} />
      </button>
    </li>
  );
}

export default function MisCitas() {
  const [pestana, setPestana] = useState("proximas");
  const [abierta, setAbierta] = useState(null);
  const d = useDatos("mis-citas", () => apiCitas.listar());
  const cat = useDatos("catalogo", apiCatalogo.publico, { frescura: 300_000 });

  const ahora = new Date().toISOString();
  const proximas = (d.datos?.citas ?? []).filter((c) => c.inicio >= ahora && c.estado !== "cancelada");
  const pasadas = (d.datos?.citas ?? []).filter((c) => c.inicio < ahora || c.estado === "cancelada").reverse();
  const lista = pestana === "proximas" ? proximas : pasadas;

  return (
    <>
      <EncabezadoPagina
        titulo="Mis citas"
        subtitulo="Puedes cambiar o cancelar una cita hasta 24 horas antes."
        acciones={
          <BotonEnlace href="/paciente/citas/nueva" icono={<CalendarPlus className="size-4" />}>
            Pedir cita
          </BotonEnlace>
        }
      />
      <Tarjeta sinRelleno>
        <div className="px-5 pt-3">
          <Pestanas
            activa={pestana}
            cambiar={setPestana}
            pestanas={[
              { valor: "proximas", texto: "Próximas", cuenta: proximas.length },
              { valor: "pasadas", texto: "Anteriores y canceladas", cuenta: pasadas.length },
            ]}
          />
        </div>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {() =>
            lista.length ? (
              <ul className="divide-y divide-borde">
                {lista.map((c) => (
                  <FilaCita key={c.id} c={c} abrir={() => setAbierta(c)} />
                ))}
              </ul>
            ) : (
              <Vacio
                titulo={pestana === "proximas" ? "No tienes citas próximas" : "Aún no hay citas anteriores"}
                texto={pestana === "proximas" ? "Reserva una cita y aparecerá aquí." : undefined}
                accion={
                  pestana === "proximas" ? (
                    <BotonEnlace href="/paciente/citas/nueva" tamano="sm">
                      Pedir cita
                    </BotonEnlace>
                  ) : undefined
                }
              />
            )
          }
        </ConEstados>
      </Tarjeta>
      <DetalleCita cita={abierta} cerrar={() => setAbierta(null)} alCambiar={() => void d.recargar()} catalogo={cat.datos} />
    </>
  );
}
