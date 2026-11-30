"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { catalogo as apiCatalogo, profesionales as apiProfesionales } from "@/lib/datos";
import { invalidarDatos, useAccion, useDatos } from "@/lib/usar-datos";
import { AreaTexto, Aviso, Avatar, Boton, Campo, Casilla, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Dialogo } from "@/components/ui/dialogo";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Buscador, Tabla } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";

const VACIO = {
  titulo: "Dra.",
  nombre: "",
  apellidos: "",
  especialidadIds: [],
  sedeIds: [],
  presentacion: "",
  activo: true,
  esTutor: false,
  numeroColegiado: "",
  telefonoInterno: "",
  notas: "",
  email: "",
  contrasenaTemporal: "",
};

/** Ficha pública + parte interna (Sprint 7) y alta de profesionales con su cuenta. */
export default function ProfesionalesAdministracion() {
  const avisar = useAvisar();
  const d = useDatos("profesionales", apiProfesionales.listar);
  const cat = useDatos("catalogo-todo", apiCatalogo.completo);
  const [editando, setEditando] = useState(null);
  const [f, setF] = useState(VACIO);
  const [busca, setBusca] = useState("");

  const abrir = (p) => {
    setF(
      p
        ? {
            ...VACIO,
            titulo: p.titulo,
            nombre: p.nombre,
            apellidos: p.apellidos,
            especialidadIds: p.especialidadIds,
            sedeIds: p.sedeIds,
            presentacion: p.presentacion,
            activo: p.activo,
            esTutor: p.esTutor,
            numeroColegiado: p.interno?.numeroColegiado ?? "",
            telefonoInterno: p.interno?.telefonoInterno ?? "",
            notas: p.interno?.notas ?? "",
          }
        : VACIO,
    );
    guardar.setError(null);
    setEditando(p ? p.id : "nuevo");
  };

  const guardar = useAccion(async () => {
    if (editando === "nuevo") {
      await apiProfesionales.crear(f);
      avisar("Profesional dado de alta. Ya puede entrar con su correo y la contraseña temporal.");
    } else {
      // En la edición no se envían los datos de la cuenta (correo y contraseña).
      const resto = { ...f };
      delete resto.email;
      delete resto.contrasenaTemporal;
      await apiProfesionales.editar(editando, resto);
      avisar("Ficha actualizada.");
    }
    invalidarDatos("catalogo");
    setEditando(null);
    void d.recargar();
  });

  const alternar = (k, id) => setF((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }));
  const err = (k) => guardar.error?.campos?.[k];
  const c = cat.datos;

  return (
    <>
      <EncabezadoPagina
        titulo="Profesionales"
        subtitulo="La parte pública aparece en el cuadro médico; la interna solo la ve la clínica."
        acciones={
          <Boton icono={<Plus className="size-4" />} onClick={() => abrir()}>
            Nuevo profesional
          </Boton>
        }
      />
      <Tarjeta sinRelleno>
        <div className="p-4">
          <Buscador valor={busca} cambiar={setBusca} placeholder="Buscar profesional…" className="max-w-sm" />
        </div>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => (
            <Tabla
              etiqueta="Profesionales"
              filas={x.profesionales.filter((p) => `${p.nombre} ${p.apellidos}`.toLowerCase().includes(busca.toLowerCase()))}
              claveFila={(p) => p.id}
              alPulsar={abrir}
              columnas={[
                {
                  clave: "n",
                  titulo: "Profesional",
                  celda: (p) => (
                    <div className="flex items-center gap-3">
                      <Avatar nombre={`${p.nombre} ${p.apellidos}`} tamano="sm" />
                      <div>
                        <p className="font-medium">
                          {p.titulo} {p.nombre} {p.apellidos}
                        </p>
                        <p className="text-xs text-tenue">Colegiado {p.interno?.numeroColegiado ?? "—"}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  clave: "e",
                  titulo: "Especialidades",
                  celda: (p) =>
                    p.especialidadIds
                      .map((i) => c?.especialidades.find((e) => e.id === i)?.nombre)
                      .filter(Boolean)
                      .join(", "),
                  secundaria: true,
                },
                {
                  clave: "s",
                  titulo: "Sedes",
                  celda: (p) =>
                    p.sedeIds
                      .map((i) => c?.sedes.find((e) => e.id === i)?.nombre)
                      .filter(Boolean)
                      .join(", "),
                  secundaria: true,
                },
                {
                  clave: "estado",
                  titulo: "Estado",
                  celda: (p) => (
                    <span className="flex gap-1.5">
                      {p.activo ? <Insignia tono="exito">Activo</Insignia> : <Insignia>Inactivo</Insignia>}
                      {p.esTutor && <Insignia tono="violeta">Tutor</Insignia>}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </ConEstados>
      </Tarjeta>

      <Dialogo
        abierto={!!editando}
        cerrar={() => setEditando(null)}
        titulo={editando === "nuevo" ? "Nuevo profesional" : "Editar profesional"}
        ancho="xl"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Boton>
            <Boton cargando={guardar.enviando} onClick={() => void guardar.ejecutar()}>
              Guardar
            </Boton>
          </>
        }
      >
        <div className="space-y-6">
          {guardar.error && <Aviso tono="peligro">{guardar.error.message}</Aviso>}
          <section>
            <h3 className="mb-3 text-sm font-semibold">Ficha pública</h3>
            <div className="grid gap-4 sm:grid-cols-[120px_1fr_1fr]">
              <Selector
                etiqueta="Tratamiento"
                value={f.titulo}
                onChange={(e) => setF((x) => ({ ...x, titulo: e.target.value }))}
                opciones={["Dra.", "Dr.", "Dña.", "D."].map((t) => ({ valor: t, texto: t }))}
              />
              <Campo
                etiqueta="Nombre"
                value={f.nombre}
                onChange={(e) => setF((x) => ({ ...x, nombre: e.target.value }))}
                error={err("nombre")}
                required
              />
              <Campo
                etiqueta="Apellidos"
                value={f.apellidos}
                onChange={(e) => setF((x) => ({ ...x, apellidos: e.target.value }))}
                error={err("apellidos")}
                required
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <fieldset>
                <legend className="mb-2 text-[13px] font-medium">Especialidades</legend>
                <div className="space-y-1.5">
                  {c?.especialidades.map((e) => (
                    <Casilla
                      key={e.id}
                      etiqueta={e.nombre}
                      checked={f.especialidadIds.includes(e.id)}
                      onChange={() => alternar("especialidadIds", e.id)}
                    />
                  ))}
                </div>
                {err("especialidadIds") && <p className="mt-1 text-xs text-rose-600">{err("especialidadIds")}</p>}
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-[13px] font-medium">Sedes donde pasa consulta</legend>
                <div className="space-y-1.5">
                  {c?.sedes.map((s) => (
                    <Casilla key={s.id} etiqueta={s.nombre} checked={f.sedeIds.includes(s.id)} onChange={() => alternar("sedeIds", s.id)} />
                  ))}
                </div>
                {err("sedeIds") && <p className="mt-1 text-xs text-rose-600">{err("sedeIds")}</p>}
              </fieldset>
            </div>
            <AreaTexto
              contenedor="mt-4"
              etiqueta="Presentación"
              rows={3}
              value={f.presentacion}
              onChange={(e) => setF((x) => ({ ...x, presentacion: e.target.value }))}
            />
            <div className="mt-4 flex flex-wrap gap-6">
              <Casilla
                etiqueta="Activo"
                descripcion="Aparece en el cuadro médico y acepta citas."
                checked={f.activo}
                onChange={(v) => setF((x) => ({ ...x, activo: v }))}
              />
              <Casilla
                etiqueta="Tutor de prácticas"
                descripcion="Puede asignar casos formativos al alumnado."
                checked={f.esTutor}
                onChange={(v) => setF((x) => ({ ...x, esTutor: v }))}
              />
            </div>
          </section>
          <section className="border-t border-borde pt-5">
            <h3 className="mb-3 text-sm font-semibold">Parte interna (solo la clínica)</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Nº de colegiado"
                value={f.numeroColegiado}
                onChange={(e) => setF((x) => ({ ...x, numeroColegiado: e.target.value }))}
                error={err("numeroColegiado")}
                required
              />
              <Campo
                etiqueta="Teléfono interno"
                value={f.telefonoInterno}
                onChange={(e) => setF((x) => ({ ...x, telefonoInterno: e.target.value }))}
              />
              <AreaTexto
                contenedor="sm:col-span-2"
                etiqueta="Notas internas"
                rows={2}
                value={f.notas}
                onChange={(e) => setF((x) => ({ ...x, notas: e.target.value }))}
              />
            </div>
          </section>
          {editando === "nuevo" && (
            <section className="border-t border-borde pt-5">
              <h3 className="mb-3 text-sm font-semibold">Cuenta de acceso</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="Correo"
                  type="email"
                  value={f.email}
                  onChange={(e) => setF((x) => ({ ...x, email: e.target.value }))}
                  error={err("email")}
                  required
                />
                <Campo
                  etiqueta="Contraseña temporal"
                  type="text"
                  value={f.contrasenaTemporal}
                  onChange={(e) => setF((x) => ({ ...x, contrasenaTemporal: e.target.value }))}
                  error={err("contrasenaTemporal")}
                  ayuda="Al entrar por primera vez configurará su segundo factor."
                  required
                />
              </div>
            </section>
          )}
        </div>
      </Dialogo>
    </>
  );
}
