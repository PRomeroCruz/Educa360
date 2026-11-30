"use client";

import Link from "next/link";
import {
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  ClipboardCheck,
  FileHeart,
  FilePen,
  FlaskConical,
  MessagesSquare,
  Users,
} from "lucide-react";
import { usePerfil } from "@/lib/sesion";
import { useDatos } from "@/lib/usar-datos";
import { panel } from "@/lib/datos/panel";
import { BotonEnlace, Tarjeta } from "@/components/ui/base";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";
import { BarrasHorizontales, BarrasVerticales, GraficoArea, Metrica } from "@/components/ui/graficos";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { InsigniaCita } from "@/components/dominio";
import { formatoDiaCorto, formatoFechaLarga, formatoHora, partesEnZona } from "@/dominio/fechas";

function saludo() {
  const h = partesEnZona(new Date()).hora;
  return h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
}

function EsqueletoPanel() {
  return (
    <div className="space-y-4" role="status" aria-label="Cargando el panel">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Esqueleto key={i} className="h-[104px] rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Esqueleto className="h-72 rounded-2xl lg:col-span-2" />
        <Esqueleto className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

function ListaCitas({ citas, vista, vacio }) {
  if (!citas.length) return <Vacio compacto titulo={vacio} icono={<CalendarCheck className="size-5" />} />;
  return (
    <ul className="divide-y divide-borde">
      {citas.map((c) => (
        <li key={c.id} className="flex items-center gap-4 px-5 py-3">
          <div className="w-14 shrink-0 text-center">
            <p className="text-sm font-semibold tabular">{formatoHora(c.inicio)}</p>
            {vista === "paciente" && <p className="text-[11px] text-tenue">{formatoDiaCorto(c.inicio)}</p>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{vista === "paciente" ? c.profesionalNombre : c.pacienteNombre}</p>
            <p className="truncate text-xs text-tenue">
              {c.servicioNombre} · {c.sedeNombre}
              {vista === "administracion" && ` · ${c.profesionalNombre}`}
            </p>
          </div>
          <InsigniaCita estado={c.estado} />
        </li>
      ))}
    </ul>
  );
}

function PanelPaciente({ d }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Metrica etiqueta="Próximas citas" valor={d.totalProximas} icono={<CalendarClock />} />
        <Metrica
          etiqueta="Resultados nuevos"
          valor={d.resultadosRecientes}
          icono={<FlaskConical />}
          tono="info"
          detalle="últimos 30 días"
        />
        <Metrica etiqueta="Mensajes sin leer" valor={d.mensajesSinLeer} icono={<MessagesSquare />} tono="aviso" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta
          className="lg:col-span-2"
          titulo="Tus próximas citas"
          acciones={
            <Link href="/paciente/citas" className="inline-flex items-center gap-0.5 text-xs font-semibold text-tenue hover:text-texto">
              Ver todas <ChevronRight className="size-3.5" />
            </Link>
          }
          sinRelleno
        >
          {d.proximas.length ? (
            <ListaCitas citas={d.proximas} vista="paciente" vacio="" />
          ) : (
            <Vacio
              titulo="No tienes citas pendientes"
              texto="Cuando reserves una cita aparecerá aquí, con la fecha, la sede y el profesional."
              accion={
                <BotonEnlace href="/paciente/citas/nueva" tamano="sm" icono={<CalendarPlus className="size-3.5" />}>
                  Pedir cita
                </BotonEnlace>
              }
            />
          )}
        </Tarjeta>
        <Tarjeta titulo="Accesos rápidos">
          <div className="grid gap-2">
            {[
              { href: "/paciente/citas/nueva", icono: CalendarPlus, texto: "Pedir una cita" },
              { href: "/paciente/historia", icono: FileHeart, texto: "Ver mi historia y resultados" },
              { href: "/mensajes", icono: MessagesSquare, texto: "Escribir a mi profesional" },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-center gap-3 rounded-xl border border-borde px-3 py-2.5 text-sm hover:bg-superficie-2"
              >
                <a.icono className="size-4 text-marca-600 dark:text-marca-300" aria-hidden />
                {a.texto}
                <ChevronRight className="ml-auto size-4 text-tenue" aria-hidden />
              </Link>
            ))}
          </div>
        </Tarjeta>
      </div>
    </>
  );
}

function PanelProfesional({ d }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica etiqueta="Citas hoy" valor={d.hoy.length} icono={<CalendarCheck />} detalle={`${d.citasSemana} esta semana`} />
        <Metrica etiqueta="Pacientes activos" valor={d.pacientesActivos} icono={<Users />} tono="info" detalle="con relación asistencial" />
        <Metrica etiqueta="Borradores abiertos" valor={d.borradores} icono={<FilePen />} tono="aviso" detalle="pendientes de firmar" />
        <Metrica
          etiqueta="Pruebas por revisar"
          valor={d.pruebasPorRevisar}
          icono={<FlaskConical />}
          tono="peligro"
          detalle="resultado o publicación"
        />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta
          className="lg:col-span-2"
          titulo="Agenda de hoy"
          acciones={
            <Link href="/profesional/agenda" className="inline-flex items-center gap-0.5 text-xs font-semibold text-tenue hover:text-texto">
              Abrir agenda <ChevronRight className="size-3.5" />
            </Link>
          }
          sinRelleno
        >
          <ListaCitas citas={d.hoy} vista="profesional" vacio="Hoy no tienes citas" />
        </Tarjeta>
        <Tarjeta titulo="Esta semana" descripcion="Citas por día">
          <BarrasVerticales datos={d.porDia} />
        </Tarjeta>
      </div>
    </>
  );
}

function PanelAdministracion({ d }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica etiqueta="Citas hoy" valor={d.citasHoy} icono={<CalendarCheck />} />
        <Metrica etiqueta="Por confirmar" valor={d.pendientes} icono={<ClipboardCheck />} tono="aviso" detalle="citas futuras pendientes" />
        <Metrica
          etiqueta="Citas del mes"
          valor={d.mes.total}
          icono={<CalendarClock />}
          tono="info"
          variacion={d.mes.variacion}
          detalle="vs mes anterior"
        />
        <Metrica etiqueta="Pacientes activos" valor={d.pacientes} icono={<Users />} tono="exito" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta className="lg:col-span-2" titulo="Actividad" descripcion="Citas no canceladas por mes · últimos 6 meses">
          <GraficoArea puntos={d.serie} unidad=" citas" />
        </Tarjeta>
        <Tarjeta titulo="Por especialidad" descripcion="Este mes">
          {d.porEspecialidad.length ? <BarrasHorizontales datos={d.porEspecialidad} /> : <Vacio compacto titulo="Sin citas este mes" />}
        </Tarjeta>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Tarjeta
          className="lg:col-span-2"
          titulo="Citas de hoy"
          acciones={
            <Link
              href="/administracion/calendario"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-tenue hover:text-texto"
            >
              Calendario <ChevronRight className="size-3.5" />
            </Link>
          }
          sinRelleno
        >
          <ListaCitas citas={d.hoy} vista="administracion" vacio="Hoy no hay citas" />
        </Tarjeta>
        <Tarjeta titulo="Estado de las citas" descripcion="Este mes">
          <BarrasHorizontales
            datos={[
              { etiqueta: "Confirmadas", valor: d.mes.confirmadas },
              { etiqueta: "Pendientes", valor: d.mes.pendientes },
              { etiqueta: "Atendidas", valor: d.mes.atendidas },
              { etiqueta: "No presentado", valor: d.mes.noPresentados },
              { etiqueta: "Canceladas", valor: d.mes.canceladas },
            ]}
            colores={["bg-marca-500", "bg-amber-500", "bg-emerald-500", "bg-rose-500", "bg-slate-400"]}
          />
          <p className="mt-4 text-xs text-tenue">
            {d.pruebasSinIniciar} {d.pruebasSinIniciar === 1 ? "prueba solicitada sin iniciar" : "pruebas solicitadas sin iniciar"}.{" "}
            <Link href="/administracion/solicitudes" className="font-semibold text-marca-600 hover:underline dark:text-marca-300">
              Ver
            </Link>
          </p>
        </Tarjeta>
      </div>
    </>
  );
}

export default function PaginaPanel() {
  const perfil = usePerfil();
  const d = useDatos("panel", panel);
  const nombre = perfil.nombre.split(" ")[0];

  const acciones =
    perfil.rol === "paciente" ? (
      <BotonEnlace href="/paciente/citas/nueva" icono={<CalendarPlus className="size-4" />}>
        Pedir cita
      </BotonEnlace>
    ) : perfil.rol === "administracion" ? (
      <>
        <BotonEnlace href="/administracion/pacientes" variante="secundario" icono={<Users className="size-4" />}>
          Pacientes
        </BotonEnlace>
        <BotonEnlace href="/administracion/citas/nueva" icono={<CalendarPlus className="size-4" />}>
          Nueva cita
        </BotonEnlace>
      </>
    ) : (
      <BotonEnlace href="/profesional/agenda" icono={<CalendarClock className="size-4" />}>
        Abrir agenda
      </BotonEnlace>
    );

  return (
    <>
      <EncabezadoPagina titulo={`${saludo()}, ${nombre}`} subtitulo={formatoFechaLarga(new Date())} acciones={acciones} />
      <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoPanel />}>
        {(x) => (
          <div className="animate-entrar">
            {x.tipo === "paciente" && <PanelPaciente d={x} />}
            {x.tipo === "profesional" && <PanelProfesional d={x} />}
            {x.tipo === "administracion" && <PanelAdministracion d={x} />}
          </div>
        )}
      </ConEstados>
    </>
  );
}
