"use client";

import { useState } from "react";
import { ShieldAlert, ShieldX } from "lucide-react";
import { auditoria } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Aviso, Boton, Campo, Casilla, Insignia, Selector, Tarjeta, cx } from "@/components/ui/base";
import { ConEstados, EsqueletoTabla } from "@/components/ui/estados";
import { Paginacion, Tabla } from "@/components/ui/tabla";
import { EncabezadoPagina } from "@/components/ui/pagina";
import { diaLocal, formatoFechaHora, sumarDias } from "@/dominio/fechas";
import { NOMBRE_ROL } from "@/dominio/roles";

const ACCIONES = {
  inicio_sesion: "Inicio de sesión",
  segundo_factor_activado: "Segundo factor activado",
  codigo_respaldo_usado: "Código de respaldo usado",
  exportacion_datos_propios: "Copia de datos descargada por el paciente",
  codigos_respaldo_regenerados: "Códigos de respaldo renovados",
  lectura_expediente: "Lectura de expediente",
  lectura_historia_propia: "Paciente consulta su historia",
  lectura_caso_formativo: "Alumno consulta caso",
  acceso_excepcional: "Acceso excepcional",
  acceso_denegado: "Acceso denegado",
  acto_creado: "Acto clínico creado",
  acto_firmado: "Acto clínico firmado",
  adenda_creada: "Adenda",
  solicitud_creada: "Prueba solicitada",
  resultado_publicado: "Resultado publicado",
  cita_creada: "Cita creada",
  cita_modificada: "Cita modificada",
  usuario_creado: "Cuenta creada",
  rol_cambiado: "Cambio de rol",
  usuario_activado: "Cuenta activada",
  usuario_desactivado: "Cuenta desactivada",
  asignacion_creada: "Caso asignado",
  asignacion_revocada: "Asignación retirada",
  contenido_publicado: "Contenido publicado",
};

/**
 * Consulta del registro de auditoría (Sprint 9). Solo lectura: nadie puede editar
 * ni borrar entradas. No contiene contenido clínico, solo quién, qué y cuándo.
 */
export default function Auditoria() {
  const hoy = diaLocal(new Date());
  const [borrador, setBorrador] = useState({ desde: sumarDias(hoy, -30), hasta: hoy });
  const [filtro, setFiltro] = useState({ desde: sumarDias(hoy, -30), hasta: hoy });
  // Pila de cursores para poder volver a páginas anteriores.
  const [cursores, setCursores] = useState([]);
  const d = useDatos(JSON.stringify(filtro), () => auditoria.consultar(filtro));

  return (
    <>
      <EncabezadoPagina
        titulo="Registro de auditoría"
        subtitulo="Quién ha accedido a qué, cuándo y con qué resultado. El registro no se puede modificar."
      />
      <Tarjeta className="mb-4">
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            setCursores([]);
            setFiltro({ ...borrador, despues: null });
          }}
        >
          <Campo
            etiqueta="Desde"
            type="date"
            value={borrador.desde ?? ""}
            onChange={(e) => setBorrador((b) => ({ ...b, desde: e.target.value }))}
          />
          <Campo
            etiqueta="Hasta"
            type="date"
            value={borrador.hasta ?? ""}
            onChange={(e) => setBorrador((b) => ({ ...b, hasta: e.target.value }))}
          />
          <Selector
            etiqueta="Tipo de acción"
            value={borrador.accion ?? ""}
            onChange={(e) => setBorrador((b) => ({ ...b, accion: e.target.value || undefined }))}
            vacio="Todas"
            opciones={Object.entries(ACCIONES).map(([valor, texto]) => ({ valor, texto }))}
          />
          <Campo
            etiqueta="Persona o expediente"
            placeholder="Nombre o identificador"
            value={borrador.texto ?? ""}
            onChange={(e) => setBorrador((b) => ({ ...b, texto: e.target.value }))}
          />
          <div className="flex items-end">
            <Boton type="submit" className="w-full">
              Filtrar
            </Boton>
          </div>
          <div className="flex flex-wrap gap-6 sm:col-span-2 lg:col-span-5">
            <Casilla
              etiqueta="Solo accesos excepcionales"
              checked={!!borrador.soloExcepcionales}
              onChange={(v) => setBorrador((b) => ({ ...b, soloExcepcionales: v }))}
            />
            <Casilla
              etiqueta="Solo accesos denegados"
              checked={!!borrador.soloDenegados}
              onChange={(v) => setBorrador((b) => ({ ...b, soloDenegados: v }))}
            />
          </div>
        </form>
      </Tarjeta>
      <Tarjeta sinRelleno>
        <ConEstados
          cargando={d.cargando}
          error={d.error}
          datos={d.datos}
          reintentar={d.recargar}
          esqueleto={<EsqueletoTabla filas={8} />}
          vacio={{ cuando: (x) => x.total === 0, titulo: "Sin registros con estos filtros" }}
        >
          {(x) => (
            <>
              {x.limiteAlcanzado && (
                <div className="p-4">
                  <Aviso tono="aviso">
                    La búsqueda por texto revisa los 500 registros más recientes: acota las fechas para buscar más atrás.
                  </Aviso>
                </div>
              )}
              <Tabla
                etiqueta="Registro de auditoría"
                filas={x.registros}
                claveFila={(r) => r.id}
                columnas={[
                  {
                    clave: "f",
                    titulo: "Fecha",
                    celda: (r) => <span className="whitespace-nowrap tabular">{formatoFechaHora(r.fecha)}</span>,
                  },
                  {
                    clave: "q",
                    titulo: "Quién",
                    celda: (r) => (
                      <div>
                        <p className="font-medium">{r.actorNombre}</p>
                        <p className="text-xs text-tenue">{r.actorRol === "sistema" ? "Sistema" : NOMBRE_ROL[r.actorRol]}</p>
                      </div>
                    ),
                  },
                  {
                    clave: "a",
                    titulo: "Acción",
                    celda: (r) => (
                      <div className={cx(r.excepcional && "font-semibold")}>
                        <span className="inline-flex items-center gap-1.5">
                          {r.excepcional && <ShieldAlert className="size-3.5 text-amber-600" aria-hidden />}
                          {r.resultado === "denegado" && <ShieldX className="size-3.5 text-rose-600" aria-hidden />}
                          {ACCIONES[r.accion] ?? r.accion}
                        </span>
                        {r.motivo && <p className="text-xs font-normal text-tenue">{r.motivo}</p>}
                      </div>
                    ),
                  },
                  {
                    clave: "r",
                    titulo: "Sobre",
                    secundaria: true,
                    celda: (r) => (
                      <span className="font-mono text-xs text-suave">
                        {r.recurso}
                        {r.recursoId ? ` · ${r.recursoId.slice(0, 10)}` : ""}
                      </span>
                    ),
                  },
                  {
                    clave: "res",
                    titulo: "Resultado",
                    celda: (r) => (
                      <span className="flex gap-1.5">
                        {r.resultado === "denegado" ? (
                          <Insignia tono="peligro">Denegado</Insignia>
                        ) : (
                          <Insignia tono="exito">Permitido</Insignia>
                        )}
                        {r.excepcional && <Insignia tono="aviso">Excepcional</Insignia>}
                      </span>
                    ),
                  },
                ]}
              />
              <Paginacion
                pagina={cursores.length + 1}
                hayMas={!!x.siguiente}
                texto={`${x.total} registros · página ${cursores.length + 1} · ${x.lecturas} lecturas`}
                anterior={() => {
                  const pila = cursores.slice(0, -1);
                  setCursores(pila);
                  setFiltro((f) => ({ ...f, despues: pila[pila.length - 1] ?? null }));
                }}
                siguiente={() => {
                  setCursores((c) => [...c, x.siguiente]);
                  setFiltro((f) => ({ ...f, despues: x.siguiente }));
                }}
              />
            </>
          )}
        </ConEstados>
      </Tarjeta>
    </>
  );
}
