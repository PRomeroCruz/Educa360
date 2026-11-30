"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, CalendarPlus, UserPlus } from "lucide-react";
import { pacientes as apiPacientes } from "@/lib/datos";
import { useAccion, useDatos, useRetardado } from "@/lib/usar-datos";
import { Aviso, Avatar, Boton, BotonEnlace, Campo, Casilla, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Dialogo } from "@/components/ui/dialogo";
import { Cargando, ConEstados, EsqueletoTabla, Vacio } from "@/components/ui/estados";
import { Buscador, Tabla } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { InsigniaCita } from "@/components/dominio";
import { esquemaAltaPaciente, erroresPorCampo } from "@/dominio/esquemas";
import { formatoDia, formatoFechaHora } from "@/dominio/fechas";

const VACIO = {
  nombre: "",
  apellidos: "",
  documento: "",
  fechaNacimiento: "",
  email: "",
  telefono: "",
  direccion: "",
  contactoEmergencia: "",
};

function AltaPaciente({ abierto, cerrar, alCrear }) {
  const avisar = useAvisar();
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const alta = useAccion(async () => {
    const v = esquemaAltaPaciente.safeParse(f);
    if (!v.success) {
      setErrores(erroresPorCampo(v.error));
      return;
    }
    setErrores({});
    await apiPacientes.crear(v.data);
    avisar("Paciente dado de alta.");
    setF(VACIO);
    cerrar();
    alCrear();
  });
  const c = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const err = (k) => errores[k] ?? alta.error?.campos?.[k];
  return (
    <Dialogo
      abierto={abierto}
      cerrar={cerrar}
      titulo="Alta de paciente"
      descripcion="Para personas que vienen a la clínica sin cuenta. Podrán registrarse después con su DNI y se enlazará esta ficha."
      ancho="lg"
      pie={
        <>
          <Boton variante="secundario" onClick={cerrar}>
            Cancelar
          </Boton>
          <Boton cargando={alta.enviando} onClick={() => void alta.ejecutar()}>
            Dar de alta
          </Boton>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {alta.error && !alta.error.campos && (
          <div className="sm:col-span-2">
            <Aviso tono="peligro">{alta.error.message}</Aviso>
          </div>
        )}
        <Campo etiqueta="Nombre" value={f.nombre} onChange={c("nombre")} error={err("nombre")} required />
        <Campo etiqueta="Apellidos" value={f.apellidos} onChange={c("apellidos")} error={err("apellidos")} required />
        <Campo etiqueta="DNI / NIE" value={f.documento} onChange={c("documento")} error={err("documento")} required />
        <Campo
          etiqueta="Fecha de nacimiento"
          type="date"
          value={f.fechaNacimiento}
          onChange={c("fechaNacimiento")}
          error={err("fechaNacimiento")}
          required
        />
        <Campo etiqueta="Teléfono" type="tel" value={f.telefono} onChange={c("telefono")} error={err("telefono")} required />
        <Campo etiqueta="Correo" type="email" value={f.email} onChange={c("email")} error={err("email")} required />
        <Campo
          etiqueta="Dirección"
          contenedor="sm:col-span-2"
          value={f.direccion}
          onChange={c("direccion")}
          error={err("direccion")}
          required
        />
        <Campo
          etiqueta="Contacto de emergencia"
          contenedor="sm:col-span-2"
          value={f.contactoEmergencia}
          onChange={c("contactoEmergencia")}
        />
      </div>
    </Dialogo>
  );
}

function FichaPaciente({ id, cerrar, alCambiar }) {
  const avisar = useAvisar();
  const d = useDatos(id ? `ficha-${id}` : null, () => apiPacientes.fichaAdministrativa(id));
  const [f, setF] = useState({
    email: "",
    telefono: "",
    direccion: "",
    contactoEmergencia: "",
    identidadVerificada: false,
    estado: "activo",
  });
  useEffect(() => {
    const p = d.datos?.paciente;
    if (p)
      setF({
        email: p.email,
        telefono: p.telefono,
        direccion: p.direccion,
        contactoEmergencia: p.contactoEmergencia ?? "",
        identidadVerificada: p.identidadVerificada,
        estado: p.estado,
      });
  }, [d.datos]);
  const guardar = useAccion(async () => {
    await apiPacientes.editar(id, f);
    avisar("Ficha actualizada.");
    alCambiar();
    cerrar();
  });
  const p = d.datos?.paciente;
  return (
    <Dialogo
      abierto={!!id}
      cerrar={cerrar}
      titulo={p ? `${p.nombre} ${p.apellidos}` : "Ficha del paciente"}
      descripcion="Datos de contacto y citas. La información clínica no es accesible desde administración."
      ancho="lg"
      pie={
        <>
          {p && (
            <BotonEnlace href={`/administracion/citas/nueva`} variante="secundario" icono={<CalendarPlus className="size-4" />}>
              Nueva cita
            </BotonEnlace>
          )}
          <Boton cargando={guardar.enviando} onClick={() => void guardar.ejecutar()} disabled={!p}>
            Guardar
          </Boton>
        </>
      }
    >
      {!p ? (
        d.error ? (
          <Aviso tono="peligro">{d.error.message}</Aviso>
        ) : (
          <Cargando />
        )
      ) : (
        <div className="space-y-5">
          {guardar.error && <Aviso tono="peligro">{guardar.error.message}</Aviso>}
          <p className="text-sm text-suave">
            {p.documento} · nacido/a el {formatoDia(p.fechaNacimiento)} · {p.uid ? "con cuenta en el portal" : "sin cuenta en el portal"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              etiqueta="Correo"
              type="email"
              value={f.email}
              onChange={(e) => setF((x) => ({ ...x, email: e.target.value }))}
              error={guardar.error?.campos?.email}
            />
            <Campo
              etiqueta="Teléfono"
              value={f.telefono}
              onChange={(e) => setF((x) => ({ ...x, telefono: e.target.value }))}
              error={guardar.error?.campos?.telefono}
            />
            <Campo
              etiqueta="Dirección"
              contenedor="sm:col-span-2"
              value={f.direccion}
              onChange={(e) => setF((x) => ({ ...x, direccion: e.target.value }))}
              error={guardar.error?.campos?.direccion}
            />
            <Campo
              etiqueta="Contacto de emergencia"
              contenedor="sm:col-span-2"
              value={f.contactoEmergencia}
              onChange={(e) => setF((x) => ({ ...x, contactoEmergencia: e.target.value }))}
            />
            <Selector
              etiqueta="Estado de la ficha"
              value={f.estado}
              onChange={(e) => setF((x) => ({ ...x, estado: e.target.value }))}
              opciones={[
                { valor: "activo", texto: "Activa" },
                { valor: "inactivo", texto: "Inactiva (no puede reservar)" },
              ]}
            />
            <div className="flex items-end pb-2">
              <Casilla
                etiqueta="Identidad verificada en persona"
                descripcion="Comprobado el documento en la clínica."
                checked={f.identidadVerificada}
                onChange={(v) => setF((x) => ({ ...x, identidadVerificada: v }))}
              />
            </div>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-medium">Citas</p>
            {d.datos.citas.length ? (
              <ul className="divide-y divide-borde rounded-xl border border-borde">
                {d.datos.citas.slice(0, 8).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-sm">
                      <span className="tabular">{formatoFechaHora(c.inicio)}</span>{" "}
                      <span className="text-tenue">· {c.profesionalNombre}</span>
                    </span>
                    <InsigniaCita estado={c.estado} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-tenue">Sin citas.</p>
            )}
          </div>
        </div>
      )}
    </Dialogo>
  );
}

export default function PacientesAdministracion() {
  const [busca, setBusca] = useState("");
  const q = useRetardado(busca.trim());
  const [extra, setExtra] = useState([]);
  const [siguiente, setSiguiente] = useState(null);
  const [masCargando, setMasCargando] = useState(false);
  const d = useDatos(`pacientes-${q}`, () => apiPacientes.buscar(q));
  const [alta, setAlta] = useState(false);
  const [ficha, setFicha] = useState(null);

  // Al cambiar la búsqueda se empieza de nuevo por la primera página.
  useEffect(() => {
    setExtra([]);
    setSiguiente(d.datos?.siguiente ?? null);
  }, [d.datos]);

  async function cargarMas() {
    if (!siguiente) return;
    setMasCargando(true);
    try {
      const r = await apiPacientes.buscar(q, siguiente);
      setExtra((e) => [...e, ...r.pacientes]);
      setSiguiente(r.siguiente);
    } finally {
      setMasCargando(false);
    }
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Pacientes"
        subtitulo="Datos de contacto y citas. Administración no tiene acceso a la historia clínica."
        acciones={
          <Boton icono={<UserPlus className="size-4" />} onClick={() => setAlta(true)}>
            Alta de paciente
          </Boton>
        }
      />
      <Tarjeta sinRelleno>
        <div className="p-4">
          <Buscador valor={busca} cambiar={setBusca} placeholder="Nombre, apellidos o DNI…" className="max-w-md" />
          <p className="mt-2 text-xs text-tenue">La búsqueda se hace en el servidor y trae 25 fichas cada vez.</p>
        </div>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => {
            const lista = [...x.pacientes, ...extra];
            if (!lista.length) return <Vacio titulo={q ? "No hay pacientes con esa búsqueda" : "Aún no hay pacientes"} />;
            return (
              <>
                <Tabla
                  etiqueta="Pacientes"
                  filas={lista}
                  claveFila={(f) => f.id}
                  alPulsar={(f) => setFicha(f.id)}
                  columnas={[
                    {
                      clave: "nombre",
                      titulo: "Paciente",
                      celda: (f) => (
                        <div className="flex items-center gap-3">
                          <Avatar nombre={`${f.nombre} ${f.apellidos}`} tamano="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {f.nombre} {f.apellidos}
                            </p>
                            <p className="text-xs text-tenue">{f.documento}</p>
                          </div>
                        </div>
                      ),
                    },
                    { clave: "tel", titulo: "Teléfono", celda: (f) => <span className="tabular">{f.telefono}</span>, secundaria: true },
                    { clave: "email", titulo: "Correo", celda: (f) => <span className="text-suave">{f.email}</span>, secundaria: true },
                    {
                      clave: "estado",
                      titulo: "Estado",
                      celda: (f) => (
                        <span className="flex flex-wrap gap-1.5">
                          {f.estado === "activo" ? <Insignia tono="exito">Activa</Insignia> : <Insignia>Inactiva</Insignia>}
                          {f.identidadVerificada && (
                            <Insignia tono="info">
                              <BadgeCheck className="size-3" /> Verificada
                            </Insignia>
                          )}
                          {!f.tieneCuenta && <Insignia>Sin cuenta</Insignia>}
                        </span>
                      ),
                    },
                  ]}
                />
                <div className="flex items-center justify-between border-t border-borde px-5 py-3">
                  <p className="text-xs text-tenue tabular">{lista.length} mostrados</p>
                  {siguiente && (
                    <Boton variante="secundario" tamano="sm" cargando={masCargando} onClick={() => void cargarMas()}>
                      Cargar más
                    </Boton>
                  )}
                </div>
              </>
            );
          }}
        </ConEstados>
      </Tarjeta>
      <AltaPaciente abierto={alta} cerrar={() => setAlta(false)} alCrear={() => void d.recargar()} />
      <FichaPaciente id={ficha} cerrar={() => setFicha(null)} alCambiar={() => void d.recargar()} />
    </>
  );
}
