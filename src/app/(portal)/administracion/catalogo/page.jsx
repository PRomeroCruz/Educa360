"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { catalogo as apiCatalogo } from "@/lib/datos";
import { invalidarDatos, useAccion, useDatos } from "@/lib/usar-datos";
import { AreaTexto, Aviso, Boton, Campo, Casilla, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Dialogo } from "@/components/ui/dialogo";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Pestanas, Tabla } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";

const VACIOS = {
  sedes: { nombre: "", direccion: "", telefono: "", horario: "L-V 08:00-20:00", activa: true },
  especialidades: { nombre: "", descripcion: "", activa: true },
  servicios: { nombre: "", especialidadId: "", duracionMin: "20", descripcion: "", activo: true },
};

/**
 * Sedes, especialidades y servicios (Sprint 9), sin tocar la base de datos.
 * Desactivar algo con citas futuras se bloquea con un mensaje que explica qué hacer.
 */
export default function Catalogo() {
  const avisar = useAvisar();
  const d = useDatos("catalogo-todo", apiCatalogo.completo);
  const [pestana, setPestana] = useState("sedes");
  const [edicion, setEdicion] = useState(null);

  const guardar = useAccion(async () => {
    const f = { ...edicion.f, ...(pestana === "servicios" ? { duracionMin: Number(edicion.f.duracionMin) } : {}) };
    if (edicion.id) await apiCatalogo.editar(pestana, edicion.id, f);
    else await apiCatalogo.crear(pestana, f);
    invalidarDatos("catalogo");
    avisar("Guardado.");
    setEdicion(null);
    void d.recargar();
  });

  const abrir = (id, f) => {
    guardar.setError(null);
    setEdicion({ id, f });
  };
  const campo = (k) => ({
    value: String(edicion?.f[k] ?? ""),
    onChange: (e) => setEdicion((x) => x && { ...x, f: { ...x.f, [k]: e.target.value } }),
    error: guardar.error?.campos?.[k],
  });
  const claveActiva = pestana === "servicios" ? "activo" : "activa";
  const estado = (activa) => (activa ? <Insignia tono="exito">Activa</Insignia> : <Insignia>Inactiva</Insignia>);

  return (
    <>
      <EncabezadoPagina
        titulo="Sedes y servicios"
        subtitulo="Lo que cambies aquí aparece al momento en el portal público y en la reserva de citas."
        acciones={
          <Boton icono={<Plus className="size-4" />} onClick={() => abrir(null, { ...VACIOS[pestana] })}>
            {pestana === "sedes" ? "Nueva sede" : pestana === "especialidades" ? "Nueva especialidad" : "Nuevo servicio"}
          </Boton>
        }
      />
      <div className="mb-4">
        <Pestanas
          activa={pestana}
          cambiar={setPestana}
          pestanas={[
            { valor: "sedes", texto: "Sedes", cuenta: d.datos?.sedes.length },
            { valor: "especialidades", texto: "Especialidades", cuenta: d.datos?.especialidades.length },
            { valor: "servicios", texto: "Servicios", cuenta: d.datos?.servicios.length },
          ]}
        />
      </div>
      <Tarjeta sinRelleno>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(c) => (
            <>
              {pestana === "sedes" && (
                <Tabla
                  etiqueta="Sedes"
                  filas={c.sedes}
                  claveFila={(s) => s.id}
                  alPulsar={(s) =>
                    abrir(s.id, { nombre: s.nombre, direccion: s.direccion, telefono: s.telefono, horario: s.horario, activa: s.activa })
                  }
                  columnas={[
                    { clave: "n", titulo: "Sede", celda: (s) => <span className="font-medium">{s.nombre}</span> },
                    { clave: "d", titulo: "Dirección", celda: (s) => <span className="text-suave">{s.direccion}</span>, secundaria: true },
                    { clave: "h", titulo: "Horario", celda: (s) => s.horario, secundaria: true },
                    { clave: "e", titulo: "Estado", celda: (s) => estado(s.activa) },
                  ]}
                />
              )}
              {pestana === "especialidades" && (
                <Tabla
                  etiqueta="Especialidades"
                  filas={c.especialidades}
                  claveFila={(s) => s.id}
                  alPulsar={(s) => abrir(s.id, { nombre: s.nombre, descripcion: s.descripcion, activa: s.activa })}
                  columnas={[
                    { clave: "n", titulo: "Especialidad", celda: (s) => <span className="font-medium">{s.nombre}</span> },
                    {
                      clave: "s",
                      titulo: "Servicios",
                      celda: (s) => <span className="tabular">{c.servicios.filter((x) => x.especialidadId === s.id).length}</span>,
                    },
                    {
                      clave: "p",
                      titulo: "Profesionales",
                      celda: (s) => (
                        <span className="tabular">{c.profesionales.filter((x) => x.especialidadIds.includes(s.id)).length}</span>
                      ),
                      secundaria: true,
                    },
                    { clave: "e", titulo: "Estado", celda: (s) => estado(s.activa) },
                  ]}
                />
              )}
              {pestana === "servicios" && (
                <Tabla
                  etiqueta="Servicios"
                  filas={c.servicios}
                  claveFila={(s) => s.id}
                  alPulsar={(s) =>
                    abrir(s.id, {
                      nombre: s.nombre,
                      especialidadId: s.especialidadId,
                      duracionMin: String(s.duracionMin),
                      descripcion: s.descripcion,
                      activo: s.activo,
                    })
                  }
                  columnas={[
                    { clave: "n", titulo: "Servicio", celda: (s) => <span className="font-medium">{s.nombre}</span> },
                    { clave: "e", titulo: "Especialidad", celda: (s) => c.especialidades.find((x) => x.id === s.especialidadId)?.nombre },
                    {
                      clave: "d",
                      titulo: "Duración",
                      celda: (s) => <span className="tabular">{s.duracionMin} min</span>,
                      secundaria: true,
                    },
                    { clave: "a", titulo: "Estado", celda: (s) => estado(s.activo) },
                  ]}
                />
              )}
            </>
          )}
        </ConEstados>
      </Tarjeta>

      <Dialogo
        abierto={!!edicion}
        cerrar={() => setEdicion(null)}
        titulo={`${edicion?.id ? "Editar" : "Nueva"} ${pestana === "sedes" ? "sede" : pestana === "especialidades" ? "especialidad" : "servicio"}`}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEdicion(null)}>
              Cancelar
            </Boton>
            <Boton cargando={guardar.enviando} onClick={() => void guardar.ejecutar()}>
              Guardar
            </Boton>
          </>
        }
      >
        {edicion && (
          <div className="space-y-4">
            {guardar.error && !guardar.error.campos && <Aviso tono="peligro">{guardar.error.message}</Aviso>}
            <Campo etiqueta="Nombre" {...campo("nombre")} required />
            {pestana === "sedes" && (
              <>
                <Campo etiqueta="Dirección" {...campo("direccion")} required />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo etiqueta="Teléfono" {...campo("telefono")} required />
                  <Campo etiqueta="Horario" {...campo("horario")} required />
                </div>
              </>
            )}
            {pestana === "servicios" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Selector
                  etiqueta="Especialidad"
                  {...campo("especialidadId")}
                  vacio="Elige"
                  opciones={(d.datos?.especialidades ?? []).map((e) => ({ valor: e.id, texto: e.nombre }))}
                />
                <Campo etiqueta="Duración (min)" type="number" min={5} max={240} {...campo("duracionMin")} />
              </div>
            )}
            {pestana !== "sedes" && <AreaTexto etiqueta="Descripción" rows={3} {...campo("descripcion")} />}
            <Casilla
              etiqueta={pestana === "servicios" ? "Activo" : "Activa"}
              descripcion="Si se desactiva, deja de ofrecerse en el portal y en la reserva."
              checked={edicion.f[claveActiva] === true}
              onChange={(v) => setEdicion((x) => x && { ...x, f: { ...x.f, [claveActiva]: v } })}
            />
          </div>
        )}
      </Dialogo>
    </>
  );
}
