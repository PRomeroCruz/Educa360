"use client";

import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { catalogo as apiCatalogo, citas as apiCitas } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { BotonEnlace, Campo, Selector, Tarjeta } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Buscador, Filtros, Paginacion, Tabla, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { InsigniaCita } from "@/components/dominio";
import { DetalleCita } from "@/components/detalle-cita";
import { diaLocal, fechaLocal, formatoFechaHora, sumarDias } from "@/dominio/fechas";

/** Tabla de citas con filtros por fechas, profesional, estado y búsqueda (sin datos clínicos). */
export default function CitasAdministracion() {
  const hoy = diaLocal(new Date());
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState(sumarDias(hoy, 13));
  const [profesionalId, setProfesionalId] = useState("");
  const [estado, setEstado] = useState("todas");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [abierta, setAbierta] = useState(null);
  const cat = useDatos("catalogo", apiCatalogo.publico, { frescura: 300_000 });
  const d = useDatos(`citas-${desde}-${hasta}-${profesionalId}`, () =>
    apiCitas.listar({
      desde: fechaLocal(desde, "00:00").toISOString(),
      hasta: fechaLocal(sumarDias(hasta, 1), "00:00").toISOString(),
      profesionalId: profesionalId || undefined,
    }),
  );

  return (
    <>
      <EncabezadoPagina
        titulo="Citas"
        subtitulo="Confirma, mueve o cancela citas. El motivo de consulta es clínico y no se muestra aquí."
        acciones={
          <BotonEnlace href="/administracion/citas/nueva" icono={<CalendarPlus className="size-4" />}>
            Nueva cita
          </BotonEnlace>
        }
      />
      <Tarjeta sinRelleno>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Campo etiqueta="Desde" type="date" value={desde} onChange={(e) => (setDesde(e.target.value), setPagina(1))} />
          <Campo etiqueta="Hasta" type="date" value={hasta} min={desde} onChange={(e) => (setHasta(e.target.value), setPagina(1))} />
          <Selector
            etiqueta="Profesional"
            value={profesionalId}
            onChange={(e) => (setProfesionalId(e.target.value), setPagina(1))}
            vacio="Todos"
            opciones={(cat.datos?.profesionales ?? []).map((p) => ({ valor: p.id, texto: `${p.titulo} ${p.nombre} ${p.apellidos}` }))}
          />
          <div className="flex items-end">
            <Buscador
              valor={busca}
              cambiar={(v) => (setBusca(v), setPagina(1))}
              placeholder="Paciente…"
              etiqueta="Buscar paciente"
              className="w-full"
            />
          </div>
        </div>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => {
            const porTexto = x.citas.filter((c) => (c.pacienteNombre ?? "").toLowerCase().includes(busca.toLowerCase()));
            const cuenta = (e) => porTexto.filter((c) => e === "todas" || c.estado === e).length;
            const lista = porTexto.filter((c) => estado === "todas" || c.estado === estado);
            const p = paginar(lista, pagina, 15);
            return (
              <>
                <div className="px-4 pb-3">
                  <Filtros
                    etiqueta="Estado"
                    valor={estado}
                    cambiar={(v) => (setEstado(v), setPagina(1))}
                    opciones={[
                      { valor: "todas", texto: "Todas", cuenta: cuenta("todas") },
                      { valor: "pendiente", texto: "Pendientes", cuenta: cuenta("pendiente") },
                      { valor: "confirmada", texto: "Confirmadas", cuenta: cuenta("confirmada") },
                      { valor: "atendida", texto: "Atendidas", cuenta: cuenta("atendida") },
                      { valor: "no_presentado", texto: "No presentado", cuenta: cuenta("no_presentado") },
                      { valor: "cancelada", texto: "Canceladas", cuenta: cuenta("cancelada") },
                    ]}
                  />
                </div>
                {lista.length ? (
                  <>
                    <Tabla
                      etiqueta="Citas"
                      filas={p.elementos}
                      claveFila={(c) => c.id}
                      alPulsar={setAbierta}
                      columnas={[
                        {
                          clave: "cuando",
                          titulo: "Fecha y hora",
                          celda: (c) => <span className="font-medium tabular">{formatoFechaHora(c.inicio)}</span>,
                        },
                        { clave: "pac", titulo: "Paciente", celda: (c) => c.pacienteNombre },
                        { clave: "prof", titulo: "Profesional", celda: (c) => c.profesionalNombre, secundaria: true },
                        {
                          clave: "serv",
                          titulo: "Servicio · Sede",
                          celda: (c) => (
                            <span className="text-suave">
                              {c.servicioNombre} · {c.sedeNombre}
                            </span>
                          ),
                          secundaria: true,
                        },
                        { clave: "estado", titulo: "Estado", celda: (c) => <InsigniaCita estado={c.estado} /> },
                      ]}
                    />
                    <Paginacion
                      pagina={p.pagina}
                      hayMas={p.hayMas}
                      texto={p.texto}
                      anterior={() => setPagina(p.pagina - 1)}
                      siguiente={() => setPagina(p.pagina + 1)}
                    />
                  </>
                ) : (
                  <p className="border-t border-borde px-5 py-12 text-center text-sm text-tenue">No hay citas con estos filtros.</p>
                )}
              </>
            );
          }}
        </ConEstados>
      </Tarjeta>
      <DetalleCita cita={abierta} cerrar={() => setAbierta(null)} alCambiar={() => void d.recargar()} catalogo={cat.datos} />
    </>
  );
}
