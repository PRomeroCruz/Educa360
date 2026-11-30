"use client";

import { useState } from "react";
import { CalendarPlus, Users } from "lucide-react";
import { ErrorCliente } from "@/lib/api";
import { AreaTexto, Aviso, Avatar, Boton, Campo, Casilla, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { Cargando, EstadoError, EsqueletoTabla, Vacio } from "@/components/ui/estados";
import { BarrasHorizontales, BarrasVerticales, GraficoArea, Metrica } from "@/components/ui/graficos";
import { Buscador, Filtros, Pestanas, Tabla } from "@/components/ui/tabla";
import { InsigniaCita, InsigniaSolicitud } from "@/components/dominio";
import { useTema } from "@/lib/tema";

function Seccion({ titulo, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-tenue">{titulo}</h2>
      {children}
    </section>
  );
}

/**
 * Catálogo de componentes y estados comunes (Sprint 6): el equipo consulta aquí
 * cómo es cada pieza antes de construir una pantalla nueva.
 */
export default function CatalogoComponentes() {
  const [dialogo, setDialogo] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [pestana, setPestana] = useState("a");
  const [filtro, setFiltro] = useState("x");
  const [casilla, setCasilla] = useState(true);
  const [busca, setBusca] = useState("");
  const [tema, cambiarTema] = useTema();

  return (
    <main id="contenido" className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Catálogo de componentes</h1>
          <p className="text-sm text-tenue">Tipografía Inter, escala de espacios de 4 px, color de marca teal y cuatro estados comunes.</p>
        </div>
        <Boton variante="secundario" onClick={() => cambiarTema(tema === "oscuro" ? "claro" : "oscuro")}>
          Cambiar a modo {tema === "oscuro" ? "claro" : "oscuro"}
        </Boton>
      </div>

      <Seccion titulo="Colores">
        <div className="flex flex-wrap gap-2">
          {["bg-marca-50", "bg-marca-100", "bg-marca-300", "bg-marca-500", "bg-marca-600", "bg-marca-700", "bg-marca-900"].map((c) => (
            <div key={c} className="text-center">
              <div className={`size-14 rounded-xl border border-borde ${c}`} />
              <p className="mt-1 text-[10px] text-tenue">{c.replace("bg-", "")}</p>
            </div>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Tipografía">
        <div className="space-y-1">
          <p className="text-2xl font-semibold tracking-tight">Título de página · 24 px</p>
          <p className="text-[15px] font-semibold">Título de tarjeta · 15 px</p>
          <p className="text-sm">Texto normal · 14 px</p>
          <p className="text-xs text-tenue">Texto secundario · 12 px</p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-tenue">Etiqueta · 11 px</p>
        </div>
      </Seccion>

      <Seccion titulo="Botones">
        <div className="flex flex-wrap items-center gap-2">
          <Boton icono={<CalendarPlus className="size-4" />}>Primario</Boton>
          <Boton variante="secundario">Secundario</Boton>
          <Boton variante="suave">Suave</Boton>
          <Boton variante="fantasma">Fantasma</Boton>
          <Boton variante="peligro">Peligro</Boton>
          <Boton cargando>Cargando</Boton>
          <Boton disabled>Desactivado</Boton>
          <Boton tamano="sm">Pequeño</Boton>
        </div>
      </Seccion>

      <Seccion titulo="Campos">
        <div className="grid gap-4 md:grid-cols-3">
          <Campo etiqueta="Campo" placeholder="Escribe…" ayuda="Texto de ayuda." />
          <Campo etiqueta="Con error" defaultValue="abc" error="Este campo no es válido." />
          <Selector etiqueta="Selector" vacio="Elige" opciones={[{ valor: "1", texto: "Opción 1" }]} />
          <AreaTexto etiqueta="Área de texto" rows={2} />
          <Casilla etiqueta="Casilla" descripcion="Con descripción" checked={casilla} onChange={setCasilla} />
          <Buscador valor={busca} cambiar={setBusca} />
        </div>
      </Seccion>

      <Seccion titulo="Insignias y avisos">
        <div className="flex flex-wrap gap-2">
          {["pendiente", "confirmada", "atendida", "no_presentado", "cancelada"].map((e) => (
            <InsigniaCita key={e} estado={e} />
          ))}
          {["solicitada", "en_curso", "con_resultado", "informada"].map((e) => (
            <InsigniaSolicitud key={e} estado={e} />
          ))}
          <Insignia tono="violeta">Tutor</Insignia>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <Aviso tono="info" titulo="Información">
            Mensaje informativo.
          </Aviso>
          <Aviso tono="exito" titulo="Hecho">
            Operación completada.
          </Aviso>
          <Aviso tono="aviso" titulo="Atención">
            Algo requiere atención.
          </Aviso>
          <Aviso tono="peligro" titulo="Error">
            Algo ha fallado y se explica qué hacer.
          </Aviso>
        </div>
      </Seccion>

      <Seccion titulo="Los cuatro estados">
        <div className="grid gap-4 md:grid-cols-2">
          <Tarjeta titulo="Cargando">
            <Cargando />
          </Tarjeta>
          <Tarjeta titulo="Vacío">
            <Vacio titulo="Aún no hay nada" texto="Explica qué aparecerá aquí y cómo empezar." accion={<Boton tamano="sm">Acción</Boton>} />
          </Tarjeta>
          <Tarjeta titulo="Error">
            <EstadoError
              error={new ErrorCliente("ERROR_INTERNO", "No se ha podido completar la operación.", 500)}
              reintentar={() => undefined}
            />
          </Tarjeta>
          <Tarjeta titulo="Sin conexión">
            <EstadoError
              error={new ErrorCliente("SIN_CONEXION", "No hay conexión con el servidor. Comprueba tu conexión.", 0)}
              reintentar={() => undefined}
            />
          </Tarjeta>
        </div>
        <Tarjeta titulo="Esqueleto de tabla" sinRelleno>
          <EsqueletoTabla filas={3} />
        </Tarjeta>
      </Seccion>

      <Seccion titulo="Métricas y gráficos">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metrica etiqueta="Citas hoy" valor={12} icono={<CalendarPlus />} variacion={8} detalle="vs ayer" />
          <Metrica etiqueta="Pacientes" valor={340} icono={<Users />} tono="info" />
          <Metrica etiqueta="Pendientes" valor={5} tono="aviso" />
          <Metrica etiqueta="Canceladas" valor={2} tono="peligro" variacion={-50} />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Tarjeta className="lg:col-span-2" titulo="Gráfico de área">
            <GraficoArea
              puntos={[
                { etiqueta: "jun", valor: 30 },
                { etiqueta: "jul", valor: 42 },
                { etiqueta: "ago", valor: 18 },
                { etiqueta: "sep", valor: 51 },
                { etiqueta: "oct", valor: 64 },
                { etiqueta: "nov", valor: 58 },
              ]}
            />
          </Tarjeta>
          <Tarjeta titulo="Barras">
            <BarrasHorizontales
              datos={[
                { etiqueta: "Medicina general", valor: 30 },
                { etiqueta: "Pediatría", valor: 12 },
                { etiqueta: "Dermatología", valor: 8 },
              ]}
            />
            <div className="mt-6">
              <BarrasVerticales alto={100} datos={["L", "M", "X", "J", "V"].map((e, i) => ({ etiqueta: e, valor: [5, 8, 3, 9, 6][i] }))} />
            </div>
          </Tarjeta>
        </div>
      </Seccion>

      <Seccion titulo="Navegación y tablas">
        <Pestanas
          activa={pestana}
          cambiar={setPestana}
          pestanas={[
            { valor: "a", texto: "Pestaña A", cuenta: 3 },
            { valor: "b", texto: "Pestaña B" },
          ]}
        />
        <Filtros
          etiqueta="Filtro"
          valor={filtro}
          cambiar={setFiltro}
          opciones={[
            { valor: "x", texto: "Todos", cuenta: 10 },
            { valor: "y", texto: "Activos", cuenta: 7 },
          ]}
        />
        <Tarjeta sinRelleno>
          <Tabla
            etiqueta="Ejemplo"
            filas={[
              { id: "1", n: "Ana Ruiz" },
              { id: "2", n: "Luis Gil" },
            ]}
            claveFila={(f) => f.id}
            columnas={[
              {
                clave: "n",
                titulo: "Nombre",
                celda: (f) => (
                  <span className="flex items-center gap-2">
                    <Avatar nombre={f.n} tamano="sm" />
                    {f.n}
                  </span>
                ),
              },
              { clave: "e", titulo: "Estado", celda: () => <Insignia tono="exito">Activo</Insignia> },
            ]}
          />
        </Tarjeta>
      </Seccion>

      <Seccion titulo="Diálogos">
        <div className="flex gap-2">
          <Boton variante="secundario" onClick={() => setDialogo(true)}>
            Abrir diálogo
          </Boton>
          <Boton variante="secundario" onClick={() => setConfirmar(true)}>
            Abrir confirmación
          </Boton>
        </div>
        <Dialogo
          abierto={dialogo}
          cerrar={() => setDialogo(false)}
          titulo="Diálogo"
          descripcion="Se cierra con Escape y atrapa el foco."
          pie={<Boton onClick={() => setDialogo(false)}>Aceptar</Boton>}
        >
          <Campo etiqueta="Campo dentro del diálogo" />
        </Dialogo>
        <Confirmar
          abierto={confirmar}
          cerrar={() => setConfirmar(false)}
          titulo="¿Seguro?"
          texto="Explica qué va a pasar exactamente."
          textoBoton="Confirmar"
          peligro
          alConfirmar={() => setConfirmar(false)}
        />
      </Seccion>
    </main>
  );
}
