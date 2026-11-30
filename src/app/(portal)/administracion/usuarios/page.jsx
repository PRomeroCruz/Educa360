"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { usuarios as apiUsuarios } from "@/lib/datos";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { usePerfil } from "@/lib/sesion";
import { Aviso, Avatar, Boton, Campo, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Buscador, Filtros, Paginacion, Tabla, paginar } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { NOMBRE_ROL, ROLES } from "@/dominio/roles";

const ROLES_INTERNOS = ["administracion", "admin_sistema", "editor", "alumno"];
const VACIO = { nombre: "", apellidos: "", email: "", telefono: "", rol: "administracion", contrasenaTemporal: "" };

/**
 * Cuentas y roles (Sprint 9). Desactivar en lugar de borrar, y cada cambio queda
 * registrado. Según la matriz aprobada, esta gestión es de administración.
 */
export default function Usuarios() {
  const yo = usePerfil();
  const avisar = useAvisar();
  const d = useDatos("usuarios", apiUsuarios.listar);
  const [busca, setBusca] = useState("");
  const [rol, setRol] = useState("todos");
  const [pagina, setPagina] = useState(1);
  const [alta, setAlta] = useState(false);
  const [f, setF] = useState(VACIO);
  const [cambio, setCambio] = useState(null);
  const [activar, setActivar] = useState(null);

  const crear = useAccion(async () => {
    await apiUsuarios.crear(f);
    avisar("Cuenta creada.");
    setAlta(false);
    setF(VACIO);
    void d.recargar();
  });
  const cambiarRol = useAccion(async () => {
    await apiUsuarios.cambiar(cambio.u.uid, { rol: cambio.rol });
    avisar("Rol cambiado. Sus sesiones abiertas se han cerrado.");
    setCambio(null);
    void d.recargar();
  });
  const cambiarActivo = useAccion(async () => {
    await apiUsuarios.cambiar(activar.uid, { activo: !activar.activo });
    avisar(activar.activo ? "Cuenta desactivada." : "Cuenta activada.");
    setActivar(null);
    void d.recargar();
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios"
        subtitulo="Las cuentas no se borran: se desactivan, para no romper el historial de auditoría."
        acciones={
          <Boton icono={<UserPlus className="size-4" />} onClick={() => (crear.setError(null), setAlta(true))}>
            Nueva cuenta
          </Boton>
        }
      />
      <Tarjeta sinRelleno>
        <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar} esqueleto={<EsqueletoTabla />}>
          {(x) => {
            const t = busca.toLowerCase();
            const porTexto = x.usuarios.filter((u) => `${u.nombre} ${u.apellidos} ${u.email}`.toLowerCase().includes(t));
            const lista = porTexto.filter((u) => rol === "todos" || u.rol === rol);
            const p = paginar(lista, pagina, 15);
            return (
              <>
                <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <Buscador valor={busca} cambiar={(v) => (setBusca(v), setPagina(1))} placeholder="Nombre o correo…" className="lg:w-72" />
                  <Filtros
                    etiqueta="Filtrar por rol"
                    valor={rol}
                    cambiar={(v) => (setRol(v), setPagina(1))}
                    opciones={[
                      { valor: "todos", texto: "Todos", cuenta: porTexto.length },
                      ...ROLES.map((r) => ({ valor: r, texto: NOMBRE_ROL[r], cuenta: porTexto.filter((u) => u.rol === r).length })),
                    ]}
                  />
                </div>
                <Tabla
                  etiqueta="Usuarios"
                  filas={p.elementos}
                  claveFila={(u) => u.uid}
                  columnas={[
                    {
                      clave: "n",
                      titulo: "Usuario",
                      celda: (u) => (
                        <div className="flex items-center gap-3">
                          <Avatar nombre={`${u.nombre} ${u.apellidos}`} tamano="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {u.nombre} {u.apellidos} {u.uid === yo.uid && <span className="text-xs text-tenue">(tú)</span>}
                            </p>
                            <p className="truncate text-xs text-tenue">{u.email}</p>
                          </div>
                        </div>
                      ),
                    },
                    {
                      clave: "r",
                      titulo: "Rol",
                      celda: (u) =>
                        ROLES_INTERNOS.includes(u.rol) && u.uid !== yo.uid ? (
                          <select
                            aria-label={`Rol de ${u.nombre}`}
                            value={u.rol}
                            onChange={(e) => setCambio({ u, rol: e.target.value })}
                            className="h-8 rounded-lg border border-borde bg-superficie px-2 text-xs"
                          >
                            {ROLES_INTERNOS.map((r) => (
                              <option key={r} value={r}>
                                {NOMBRE_ROL[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-sm">{NOMBRE_ROL[u.rol]}</span>
                        ),
                    },
                    {
                      clave: "e",
                      titulo: "Estado",
                      celda: (u) =>
                        u.activo !== false ? <Insignia tono="exito">Activa</Insignia> : <Insignia tono="peligro">Desactivada</Insignia>,
                    },
                    {
                      clave: "a",
                      titulo: "",
                      className: "text-right",
                      celda: (u) =>
                        u.uid !== yo.uid && (
                          <Boton tamano="sm" variante={u.activo !== false ? "fantasma" : "secundario"} onClick={() => setActivar(u)}>
                            {u.activo !== false ? "Desactivar" : "Activar"}
                          </Boton>
                        ),
                    },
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
            );
          }}
        </ConEstados>
      </Tarjeta>

      <Dialogo
        abierto={alta}
        cerrar={() => setAlta(false)}
        titulo="Nueva cuenta interna"
        descripcion="Profesionales: desde «Profesionales». Pacientes: desde «Pacientes» o registrándose."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setAlta(false)}>
              Cancelar
            </Boton>
            <Boton cargando={crear.enviando} onClick={() => void crear.ejecutar()}>
              Crear cuenta
            </Boton>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {crear.error && !crear.error.campos && (
            <div className="sm:col-span-2">
              <Aviso tono="peligro">{crear.error.message}</Aviso>
            </div>
          )}
          <Campo
            etiqueta="Nombre"
            value={f.nombre}
            onChange={(e) => setF((x) => ({ ...x, nombre: e.target.value }))}
            error={crear.error?.campos?.nombre}
            required
          />
          <Campo
            etiqueta="Apellidos"
            value={f.apellidos}
            onChange={(e) => setF((x) => ({ ...x, apellidos: e.target.value }))}
            error={crear.error?.campos?.apellidos}
            required
          />
          <Campo
            etiqueta="Correo"
            type="email"
            value={f.email}
            onChange={(e) => setF((x) => ({ ...x, email: e.target.value }))}
            error={crear.error?.campos?.email}
            required
          />
          <Campo
            etiqueta="Teléfono"
            value={f.telefono}
            onChange={(e) => setF((x) => ({ ...x, telefono: e.target.value }))}
            error={crear.error?.campos?.telefono}
          />
          <Selector
            etiqueta="Rol"
            value={f.rol}
            onChange={(e) => setF((x) => ({ ...x, rol: e.target.value }))}
            opciones={ROLES_INTERNOS.map((r) => ({ valor: r, texto: NOMBRE_ROL[r] }))}
          />
          <Campo
            etiqueta="Contraseña temporal"
            value={f.contrasenaTemporal}
            onChange={(e) => setF((x) => ({ ...x, contrasenaTemporal: e.target.value }))}
            error={crear.error?.campos?.contrasenaTemporal}
            required
          />
        </div>
      </Dialogo>
      <Confirmar
        abierto={!!cambio}
        cerrar={() => setCambio(null)}
        titulo="Cambiar rol"
        texto={
          cambio
            ? `${cambio.u.nombre} ${cambio.u.apellidos} pasará de ${NOMBRE_ROL[cambio.u.rol]} a ${NOMBRE_ROL[cambio.rol]}. Sus sesiones abiertas se cerrarán y el cambio quedará registrado.`
            : ""
        }
        textoBoton="Cambiar rol"
        cargando={cambiarRol.enviando}
        alConfirmar={() => void cambiarRol.ejecutar()}
      >
        {cambiarRol.error && (
          <div className="mt-3">
            <Aviso tono="peligro">{cambiarRol.error.message}</Aviso>
          </div>
        )}
      </Confirmar>
      <Confirmar
        abierto={!!activar}
        cerrar={() => setActivar(null)}
        titulo={activar?.activo !== false ? "Desactivar cuenta" : "Activar cuenta"}
        texto={
          activar?.activo !== false
            ? "La persona no podrá entrar y se cerrarán sus sesiones. Sus datos y su historial se conservan."
            : "La persona podrá volver a entrar con sus credenciales."
        }
        textoBoton={activar?.activo !== false ? "Desactivar" : "Activar"}
        peligro={activar?.activo !== false}
        cargando={cambiarActivo.enviando}
        alConfirmar={() => void cambiarActivo.ejecutar()}
      >
        {cambiarActivo.error && (
          <div className="mt-3">
            <Aviso tono="peligro">{cambiarActivo.error.message}</Aviso>
          </div>
        )}
      </Confirmar>
    </>
  );
}
