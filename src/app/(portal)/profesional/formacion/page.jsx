"use client";

import { useState } from "react";
import { GraduationCap, Plus, UserPlus } from "lucide-react";
import { formacion, pacientes as apiPacientes } from "@/lib/datos";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { usePerfil } from "@/lib/sesion";
import { Aviso, Boton, Campo, Casilla, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { diaLocal, fechaLocal, formatoFecha, sumarDias } from "@/dominio/fechas";

/** Casos formativos del tutor (Sprint 10): crear caso, asignar con fecha de fin y retirar. */
export default function FormacionTutor() {
  const perfil = usePerfil();
  const avisar = useAvisar();
  const d = useDatos(perfil.esTutor ? "tutor" : null, formacion.tutor);
  const pacs = useDatos("mis-pacientes", apiPacientes.listar);
  const [nuevoCaso, setNuevoCaso] = useState(false);
  const [asignarA, setAsignarA] = useState(null);
  const [revocar, setRevocar] = useState(null);
  const [caso, setCaso] = useState({ pacienteId: "", titulo: "" });
  const [asig, setAsig] = useState({
    alumnoUid: "",
    hasta: sumarDias(diaLocal(new Date()), 30),
    alcance: { historia: true, diagnosticos: true, pruebas: false },
  });

  const crearCaso = useAccion(async () => {
    await formacion.crearCaso(caso.pacienteId, caso.titulo);
    avisar("Caso creado.");
    setNuevoCaso(false);
    setCaso({ pacienteId: "", titulo: "" });
    void d.recargar();
  });
  const asignar = useAccion(async () => {
    await formacion.asignar({
      casoId: asignarA,
      alumnoUid: asig.alumnoUid,
      alcance: asig.alcance,
      hasta: fechaLocal(asig.hasta, "23:59").toISOString(),
    });
    avisar("Caso asignado. El alumno ya lo ve en su lista.");
    setAsignarA(null);
    void d.recargar();
  });
  const quitar = useAccion(async () => {
    await formacion.revocar(revocar);
    avisar("Acceso retirado.");
    setRevocar(null);
    void d.recargar();
  });

  if (!perfil.esTutor) {
    return (
      <Vacio
        titulo="Esta sección es para tutores"
        texto="Pide a administración que te marque como tutor en tu ficha."
        icono={<GraduationCap className="size-5" />}
      />
    );
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Casos formativos"
        subtitulo="El alumnado solo ve los casos que le asignas, sin datos identificativos y hasta la fecha que fijes."
        acciones={
          <Boton icono={<Plus className="size-4" />} onClick={() => setNuevoCaso(true)}>
            Nuevo caso
          </Boton>
        }
      />
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-64 rounded-2xl" />}
      >
        {(x) => (
          <div className="grid gap-4 lg:grid-cols-2">
            <Tarjeta titulo="Mis casos" sinRelleno>
              {x.casos.length ? (
                <ul className="divide-y divide-borde">
                  {x.casos.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{c.titulo}</p>
                        <p className="truncate text-xs text-tenue">
                          Expediente de {c.pacienteNombre} · creado {formatoFecha(c.creadoEn)}
                        </p>
                      </div>
                      <Boton tamano="sm" variante="secundario" icono={<UserPlus className="size-3.5" />} onClick={() => setAsignarA(c.id)}>
                        Asignar
                      </Boton>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vacio compacto titulo="Aún no has creado casos" />
              )}
            </Tarjeta>
            <Tarjeta titulo="Asignaciones" sinRelleno>
              {x.asignaciones.length ? (
                <ul className="divide-y divide-borde">
                  {x.asignaciones.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{a.alumnoNombre}</p>
                        <p className="truncate text-xs text-tenue">
                          {a.casoTitulo} · hasta {formatoFecha(a.hasta)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-tenue">
                          Ve:{" "}
                          {[a.alcance.historia && "historia", a.alcance.diagnosticos && "diagnósticos", a.alcance.pruebas && "pruebas"]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {a.revocada ? (
                          <Insignia>Retirada</Insignia>
                        ) : a.vigente ? (
                          <Insignia tono="exito">Vigente</Insignia>
                        ) : (
                          <Insignia tono="aviso">Caducada</Insignia>
                        )}
                        {a.vigente && (
                          <Boton tamano="sm" variante="fantasma" onClick={() => setRevocar(a.id)}>
                            Retirar
                          </Boton>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vacio compacto titulo="No hay asignaciones" />
              )}
            </Tarjeta>

            <Dialogo
              abierto={!!asignarA}
              cerrar={() => setAsignarA(null)}
              titulo="Asignar caso"
              descripcion="Sin fecha de fin no hay asignación: el acceso caduca solo."
              pie={
                <>
                  <Boton variante="secundario" onClick={() => setAsignarA(null)}>
                    Cancelar
                  </Boton>
                  <Boton cargando={asignar.enviando} disabled={!asig.alumnoUid} onClick={() => void asignar.ejecutar()}>
                    Asignar
                  </Boton>
                </>
              }
            >
              <div className="space-y-4">
                {asignar.error && <Aviso tono="peligro">{asignar.error.message}</Aviso>}
                <Selector
                  etiqueta="Alumno"
                  value={asig.alumnoUid}
                  onChange={(e) => setAsig((s) => ({ ...s, alumnoUid: e.target.value }))}
                  vacio="Elige un alumno"
                  opciones={x.alumnos.map((a) => ({ valor: a.uid, texto: a.nombre }))}
                  required
                />
                <Campo
                  etiqueta="Acceso hasta (incluido)"
                  type="date"
                  min={sumarDias(diaLocal(new Date()), 1)}
                  value={asig.hasta}
                  onChange={(e) => setAsig((s) => ({ ...s, hasta: e.target.value }))}
                  error={asignar.error?.campos?.hasta}
                  required
                />
                <fieldset className="space-y-2">
                  <legend className="mb-1 text-[13px] font-medium">Qué parte del expediente verá</legend>
                  <Casilla
                    etiqueta="Historia (consultas)"
                    checked={asig.alcance.historia}
                    onChange={(v) => setAsig((s) => ({ ...s, alcance: { ...s.alcance, historia: v } }))}
                  />
                  <Casilla
                    etiqueta="Diagnósticos"
                    checked={asig.alcance.diagnosticos}
                    onChange={(v) => setAsig((s) => ({ ...s, alcance: { ...s.alcance, diagnosticos: v } }))}
                  />
                  <Casilla
                    etiqueta="Pruebas y resultados"
                    checked={asig.alcance.pruebas}
                    onChange={(v) => setAsig((s) => ({ ...s, alcance: { ...s.alcance, pruebas: v } }))}
                  />
                </fieldset>
              </div>
            </Dialogo>
          </div>
        )}
      </ConEstados>

      <Dialogo
        abierto={nuevoCaso}
        cerrar={() => setNuevoCaso(false)}
        titulo="Nuevo caso formativo"
        descripcion="Solo puedes usar expedientes de pacientes a los que atiendes."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setNuevoCaso(false)}>
              Cancelar
            </Boton>
            <Boton cargando={crearCaso.enviando} disabled={!caso.pacienteId} onClick={() => void crearCaso.ejecutar()}>
              Crear caso
            </Boton>
          </>
        }
      >
        <div className="space-y-4">
          {crearCaso.error && !crearCaso.error.campos && <Aviso tono="peligro">{crearCaso.error.message}</Aviso>}
          <Selector
            etiqueta="Paciente"
            value={caso.pacienteId}
            onChange={(e) => setCaso((c) => ({ ...c, pacienteId: e.target.value }))}
            vacio="Elige un paciente"
            opciones={(pacs.datos?.pacientes ?? []).map((p) => ({ valor: p.id, texto: `${p.nombre} ${p.apellidos}` }))}
            required
          />
          <Campo
            etiqueta="Título del caso"
            value={caso.titulo}
            onChange={(e) => setCaso((c) => ({ ...c, titulo: e.target.value }))}
            placeholder="Ej. Cefalea tensional en adulto joven"
            ayuda="No pongas el nombre del paciente: el alumno verá este título."
            error={crearCaso.error?.campos?.titulo}
            required
          />
        </div>
      </Dialogo>
      <Confirmar
        abierto={!!revocar}
        cerrar={() => setRevocar(null)}
        titulo="Retirar el acceso"
        texto="El alumno dejará de ver este caso en su siguiente acción, aunque tenga la pantalla abierta."
        textoBoton="Retirar"
        peligro
        cargando={quitar.enviando}
        alConfirmar={() => void quitar.ejecutar()}
      />
    </>
  );
}
