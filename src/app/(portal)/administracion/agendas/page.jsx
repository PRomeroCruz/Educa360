"use client";

import { useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { agendas as apiAgendas, catalogo as apiCatalogo } from "@/lib/datos";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { Aviso, Boton, Campo, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { diaLocal, formatoDia } from "@/dominio/fechas";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const TIPO = { vacaciones: "Vacaciones", festivo: "Festivo", bloqueo: "Bloqueo" };

/**
 * Plantillas de disponibilidad por profesional y sede (Sprint 7) y excepciones:
 * vacaciones, festivos y bloqueos puntuales. Pensado para administración, no para programadores.
 */
export default function Agendas() {
  const avisar = useAvisar();
  const cat = useDatos("catalogo", apiCatalogo.publico, { frescura: 300_000 });
  const [profesionalId, setProfesionalId] = useState("");
  const ag = useDatos(profesionalId ? `agendas-${profesionalId}` : null, () => apiAgendas.listar(profesionalId));
  const bl = useDatos("bloqueos", apiAgendas.bloqueos);
  const [franja, setFranja] = useState(null);
  const [bloqueo, setBloqueo] = useState(null);
  const [retirar, setRetirar] = useState(null);

  const c = cat.datos;
  const prof = c?.profesionales.find((p) => p.id === profesionalId);
  const nombreSede = (id) => c?.sedes.find((s) => s.id === id)?.nombre ?? "—";
  const nombreProf = (id) => {
    const p = c?.profesionales.find((x) => x.id === id);
    return p ? `${p.titulo} ${p.nombre} ${p.apellidos}` : "—";
  };

  const crearFranja = useAccion(async () => {
    await apiAgendas.crear({ profesionalId, ...franja });
    avisar("Franja añadida.");
    setFranja(null);
    void ag.recargar();
  });
  const borrarFranja = useAccion(async () => {
    await apiAgendas.retirar(retirar.id);
    avisar("Franja retirada. Las citas ya reservadas se mantienen.");
    setRetirar(null);
    void ag.recargar();
  });
  const crearBloqueo = useAccion(async () => {
    const b = bloqueo;
    await apiAgendas.crearBloqueo({
      ...b,
      sedeId: b.sedeId || null,
      profesionalId: b.profesionalId || null,
      horaInicio: b.horaInicio || null,
      horaFin: b.horaFin || null,
    });
    avisar("Bloqueo creado. Los huecos afectados desaparecen al momento.");
    setBloqueo(null);
    void bl.recargar();
  });
  const borrarBloqueo = useAccion(async (id) => {
    await apiAgendas.borrarBloqueo(id);
    avisar("Bloqueo eliminado.");
    void bl.recargar();
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Agendas"
        subtitulo="Define cuándo pasa consulta cada profesional y marca vacaciones, festivos o bloqueos."
      />
      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Tarjeta
          titulo="Plantilla semanal"
          descripcion="Franjas de consulta por día y sede. No se permiten solapes, ni entre sedes."
          acciones={
            profesionalId && (
              <Boton
                tamano="sm"
                icono={<Plus className="size-3.5" />}
                onClick={() =>
                  setFranja({ sedeId: prof?.sedeIds[0] ?? "", diaSemana: "1", inicio: "09:00", fin: "14:00", duracionMin: "20" })
                }
              >
                Añadir franja
              </Boton>
            )
          }
        >
          <div className="mb-4 max-w-sm">
            <Selector
              etiqueta="Profesional"
              value={profesionalId}
              onChange={(e) => setProfesionalId(e.target.value)}
              vacio="Elige un profesional"
              opciones={(c?.profesionales ?? []).map((p) => ({ valor: p.id, texto: `${p.titulo} ${p.nombre} ${p.apellidos}` }))}
            />
          </div>
          {!profesionalId ? (
            <Vacio compacto titulo="Elige un profesional para ver su plantilla" />
          ) : (
            <ConEstados
              cargando={ag.cargando}
              error={ag.error}
              datos={ag.datos}
              reintentar={ag.recargar}
              esqueleto={<Esqueleto className="h-48 rounded-xl" />}
            >
              {(x) => (
                <div className="space-y-2">
                  {DIAS.map((dia, i) => {
                    const franjas = x.agendas.filter((a) => a.diaSemana === i + 1);
                    return (
                      <div key={dia} className="flex flex-wrap items-center gap-2 rounded-xl border border-borde px-3 py-2">
                        <span className="w-24 text-sm font-medium">{dia}</span>
                        {franjas.length === 0 && <span className="text-xs text-tenue">Sin consulta</span>}
                        {franjas.map((a) => (
                          <span
                            key={a.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-marca-50 py-1 pl-2.5 pr-1 text-xs text-marca-800 dark:bg-marca-900/40 dark:text-marca-100"
                          >
                            <span className="tabular">
                              {a.inicio}–{a.fin}
                            </span>
                            · {nombreSede(a.sedeId)} · {a.duracionMin} min
                            <button
                              onClick={() => setRetirar(a)}
                              className="rounded p-0.5 hover:bg-marca-100 dark:hover:bg-marca-800"
                              aria-label={`Retirar franja del ${dia} de ${a.inicio} a ${a.fin}`}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </ConEstados>
          )}
        </Tarjeta>

        <Tarjeta
          titulo="Vacaciones, festivos y bloqueos"
          descripcion="Excepciones a la plantilla que aún no han terminado."
          acciones={
            <Boton
              tamano="sm"
              variante="secundario"
              icono={<CalendarOff className="size-3.5" />}
              onClick={() =>
                setBloqueo({
                  tipo: "vacaciones",
                  alcance: "profesional",
                  sedeId: "",
                  profesionalId,
                  desde: diaLocal(new Date()),
                  hasta: diaLocal(new Date()),
                  horaInicio: "",
                  horaFin: "",
                  motivo: "",
                })
              }
            >
              Nuevo
            </Boton>
          }
          sinRelleno
        >
          <ConEstados
            cargando={bl.cargando}
            error={bl.error}
            datos={bl.datos}
            reintentar={bl.recargar}
            vacio={{ cuando: (x) => !x.bloqueos.length, titulo: "No hay bloqueos próximos" }}
          >
            {(x) => (
              <ul className="divide-y divide-borde">
                {x.bloqueos.map((b) => (
                  <li key={b.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Insignia tono={b.tipo === "festivo" ? "violeta" : b.tipo === "vacaciones" ? "info" : "aviso"}>
                          {TIPO[b.tipo]}
                        </Insignia>
                        <span className="text-sm font-medium">{b.motivo}</span>
                      </div>
                      <p className="mt-1 text-xs text-tenue">
                        {b.desde === b.hasta ? formatoDia(b.desde) : `${formatoDia(b.desde)} – ${formatoDia(b.hasta)}`}
                        {b.horaInicio && ` · ${b.horaInicio}–${b.horaFin}`} ·{" "}
                        {b.alcance === "global"
                          ? "Todas las sedes"
                          : b.alcance === "sede"
                            ? nombreSede(b.sedeId)
                            : nombreProf(b.profesionalId)}
                      </p>
                    </div>
                    <Boton
                      variante="fantasma"
                      tamano="sm"
                      aria-label="Eliminar bloqueo"
                      cargando={borrarBloqueo.enviando}
                      onClick={() => void borrarBloqueo.ejecutar(b.id)}
                    >
                      <Trash2 className="size-4" />
                    </Boton>
                  </li>
                ))}
              </ul>
            )}
          </ConEstados>
        </Tarjeta>
      </div>

      <Dialogo
        abierto={!!franja}
        cerrar={() => setFranja(null)}
        titulo="Nueva franja de consulta"
        descripcion={prof ? `${prof.titulo} ${prof.nombre} ${prof.apellidos}` : undefined}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setFranja(null)}>
              Cancelar
            </Boton>
            <Boton cargando={crearFranja.enviando} onClick={() => void crearFranja.ejecutar()}>
              Añadir
            </Boton>
          </>
        }
      >
        {franja && (
          <div className="grid gap-4 sm:grid-cols-2">
            {crearFranja.error && (
              <div className="sm:col-span-2">
                <Aviso tono="peligro">{crearFranja.error.message}</Aviso>
              </div>
            )}
            <Selector
              etiqueta="Día"
              value={franja.diaSemana}
              onChange={(e) => setFranja({ ...franja, diaSemana: e.target.value })}
              opciones={DIAS.map((d, i) => ({ valor: String(i + 1), texto: d }))}
            />
            <Selector
              etiqueta="Sede"
              value={franja.sedeId}
              onChange={(e) => setFranja({ ...franja, sedeId: e.target.value })}
              opciones={(c?.sedes ?? []).filter((s) => prof?.sedeIds.includes(s.id)).map((s) => ({ valor: s.id, texto: s.nombre }))}
            />
            <Campo etiqueta="Desde" type="time" value={franja.inicio} onChange={(e) => setFranja({ ...franja, inicio: e.target.value })} />
            <Campo
              etiqueta="Hasta"
              type="time"
              value={franja.fin}
              onChange={(e) => setFranja({ ...franja, fin: e.target.value })}
              error={crearFranja.error?.campos?.fin}
            />
            <Selector
              etiqueta="Duración de cada cita"
              value={franja.duracionMin}
              onChange={(e) => setFranja({ ...franja, duracionMin: e.target.value })}
              opciones={["10", "15", "20", "30", "45", "60"].map((m) => ({ valor: m, texto: `${m} minutos` }))}
            />
          </div>
        )}
      </Dialogo>

      <Dialogo
        abierto={!!bloqueo}
        cerrar={() => setBloqueo(null)}
        titulo="Nuevo bloqueo"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setBloqueo(null)}>
              Cancelar
            </Boton>
            <Boton cargando={crearBloqueo.enviando} onClick={() => void crearBloqueo.ejecutar()}>
              Crear
            </Boton>
          </>
        }
      >
        {bloqueo && (
          <div className="grid gap-4 sm:grid-cols-2">
            {crearBloqueo.error && !crearBloqueo.error.campos && (
              <div className="sm:col-span-2">
                <Aviso tono="peligro">{crearBloqueo.error.message}</Aviso>
              </div>
            )}
            <Selector
              etiqueta="Tipo"
              value={bloqueo.tipo}
              onChange={(e) => setBloqueo({ ...bloqueo, tipo: e.target.value })}
              opciones={[
                { valor: "vacaciones", texto: "Vacaciones" },
                { valor: "festivo", texto: "Festivo" },
                { valor: "bloqueo", texto: "Bloqueo puntual" },
              ]}
            />
            <Selector
              etiqueta="Afecta a"
              value={bloqueo.alcance}
              onChange={(e) => setBloqueo({ ...bloqueo, alcance: e.target.value })}
              opciones={[
                { valor: "profesional", texto: "Un profesional" },
                { valor: "sede", texto: "Una sede" },
                { valor: "global", texto: "Toda la clínica" },
              ]}
            />
            {bloqueo.alcance === "profesional" && (
              <Selector
                contenedor="sm:col-span-2"
                etiqueta="Profesional"
                value={bloqueo.profesionalId}
                onChange={(e) => setBloqueo({ ...bloqueo, profesionalId: e.target.value })}
                vacio="Elige"
                error={crearBloqueo.error?.campos?.profesionalId}
                opciones={(c?.profesionales ?? []).map((p) => ({ valor: p.id, texto: `${p.titulo} ${p.nombre} ${p.apellidos}` }))}
              />
            )}
            {bloqueo.alcance === "sede" && (
              <Selector
                contenedor="sm:col-span-2"
                etiqueta="Sede"
                value={bloqueo.sedeId}
                onChange={(e) => setBloqueo({ ...bloqueo, sedeId: e.target.value })}
                vacio="Elige"
                error={crearBloqueo.error?.campos?.sedeId}
                opciones={(c?.sedes ?? []).map((s) => ({ valor: s.id, texto: s.nombre }))}
              />
            )}
            <Campo etiqueta="Desde" type="date" value={bloqueo.desde} onChange={(e) => setBloqueo({ ...bloqueo, desde: e.target.value })} />
            <Campo
              etiqueta="Hasta (incluido)"
              type="date"
              value={bloqueo.hasta}
              min={bloqueo.desde}
              onChange={(e) => setBloqueo({ ...bloqueo, hasta: e.target.value })}
              error={crearBloqueo.error?.campos?.hasta}
            />
            <Campo
              etiqueta="Hora inicio (opcional)"
              type="time"
              value={bloqueo.horaInicio}
              onChange={(e) => setBloqueo({ ...bloqueo, horaInicio: e.target.value })}
              ayuda="Vacío = día completo."
            />
            <Campo
              etiqueta="Hora fin (opcional)"
              type="time"
              value={bloqueo.horaFin}
              onChange={(e) => setBloqueo({ ...bloqueo, horaFin: e.target.value })}
              error={crearBloqueo.error?.campos?.horaFin}
            />
            <Campo
              contenedor="sm:col-span-2"
              etiqueta="Motivo"
              value={bloqueo.motivo}
              onChange={(e) => setBloqueo({ ...bloqueo, motivo: e.target.value })}
              error={crearBloqueo.error?.campos?.motivo}
              required
            />
          </div>
        )}
      </Dialogo>
      <Confirmar
        abierto={!!retirar}
        cerrar={() => setRetirar(null)}
        titulo="Retirar franja"
        texto="Dejarán de ofrecerse huecos en esta franja. Las citas ya reservadas no se tocan."
        textoBoton="Retirar"
        peligro
        cargando={borrarFranja.enviando}
        alConfirmar={() => void borrarFranja.ejecutar()}
      />
    </>
  );
}
