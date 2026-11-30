"use client";

import { Suspense, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { FilePlus2, FlaskConical, Lock, MessageSquarePlus, PenLine, ShieldAlert, Send, Upload } from "lucide-react";
import { actos as apiActos, pacientes as apiPacientes, solicitudes as apiSolicitudes } from "@/lib/datos";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { AreaTexto, Aviso, Avatar, Boton, BotonEnlace, Campo, Detalles, Insignia, Tarjeta } from "@/components/ui/base";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { Cargando, EstadoError, Vacio } from "@/components/ui/estados";
import { Pestanas } from "@/components/ui/tabla";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { EditorActo } from "@/components/editor-acto";
import { TarjetaActo, TarjetaPrueba } from "@/components/historia";
import { InsigniaCita } from "@/components/dominio";
import { edad, formatoDia, formatoFechaHora } from "@/dominio/fechas";

/** Pantalla cuando no hay relación asistencial: se ofrece el acceso excepcional con motivo. */
function SinRelacion({ pacienteId, mensaje, alConceder }) {
  const [motivo, setMotivo] = useState("");
  const pedir = useAccion(async () => {
    await apiPacientes.accesoExcepcional(pacienteId, motivo);
    alConceder();
  });
  return (
    <Tarjeta className="mx-auto max-w-xl">
      <div className="py-4 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
          <Lock className="size-6" aria-hidden />
        </div>
        <h2 className="text-lg font-semibold">Expediente protegido</h2>
        <p className="mt-1 text-sm text-suave">{mensaje}</p>
      </div>
      <div className="space-y-4 border-t border-borde pt-5">
        <Aviso tono="aviso" icono={<ShieldAlert className="size-4" />} titulo="Acceso excepcional">
          Úsalo solo si hay un motivo real (urgencia, sustitución…). Quedará registrado como excepcional, lo verá el paciente y se revisa en
          la auditoría. Dura 12 horas.
        </Aviso>
        <AreaTexto
          etiqueta="Motivo del acceso"
          rows={3}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          ayuda={`Explica por qué necesitas acceder. Mínimo 20 caracteres (${motivo.trim().length}/20).`}
          error={pedir.error?.campos?.motivo ?? pedir.error?.message}
          required
        />
        <div className="flex justify-end gap-2">
          <BotonEnlace href="/profesional/pacientes" variante="secundario">
            Volver
          </BotonEnlace>
          <Boton variante="peligro" disabled={motivo.trim().length < 20} cargando={pedir.enviando} onClick={() => void pedir.ejecutar()}>
            Acceder dejando constancia
          </Boton>
        </div>
      </div>
    </Tarjeta>
  );
}

/** Acciones del flujo de una prueba según su estado (Sprint 8). */
function AccionesPrueba({ p, recargar }) {
  const avisar = useAvisar();
  const [dialogo, setDialogo] = useState(null);
  const [texto, setTexto] = useState("");
  const accion = useAccion(async (f, ok) => {
    await f();
    avisar(ok);
    setDialogo(null);
    setTexto("");
    recargar();
  });

  return (
    <>
      {p.estado === "solicitada" && (
        <Boton
          tamano="sm"
          variante="secundario"
          cargando={accion.enviando}
          onClick={() => void accion.ejecutar(() => apiSolicitudes.marcarEnCurso(p.id), "Marcada en curso.")}
        >
          Marcar en curso
        </Boton>
      )}
      {p.estado === "en_curso" && (
        <Boton tamano="sm" variante="secundario" icono={<Upload className="size-3.5" />} onClick={() => setDialogo("resultado")}>
          Añadir resultado
        </Boton>
      )}
      {p.estado === "con_resultado" && (
        <Boton tamano="sm" variante="secundario" icono={<PenLine className="size-3.5" />} onClick={() => setDialogo("informe")}>
          Redactar y firmar informe
        </Boton>
      )}
      {p.estado === "informada" && !p.publicadoEn && (
        <Boton tamano="sm" icono={<Send className="size-3.5" />} onClick={() => setDialogo("publicar")}>
          Publicar al paciente
        </Boton>
      )}

      <Dialogo
        abierto={dialogo === "resultado" || dialogo === "informe"}
        cerrar={() => setDialogo(null)}
        titulo={dialogo === "resultado" ? "Resultado de la prueba" : "Informe firmado"}
        descripcion={
          dialogo === "informe"
            ? "El informe, una vez firmado, no se modifica."
            : "Texto del resultado recibido. No se publica al paciente hasta que lo decidas."
        }
        pie={
          <>
            <Boton variante="secundario" onClick={() => setDialogo(null)}>
              Cancelar
            </Boton>
            <Boton
              cargando={accion.enviando}
              onClick={() =>
                void accion.ejecutar(
                  () => (dialogo === "resultado" ? apiSolicitudes.resultado(p.id, texto) : apiSolicitudes.informar(p.id, texto)),
                  dialogo === "resultado" ? "Resultado guardado." : "Informe firmado.",
                )
              }
            >
              {dialogo === "resultado" ? "Guardar resultado" : "Firmar informe"}
            </Boton>
          </>
        }
      >
        {accion.error && (
          <div className="mb-3">
            <Aviso tono="peligro">{accion.error.message}</Aviso>
          </div>
        )}
        <AreaTexto
          etiqueta={dialogo === "resultado" ? "Resultado" : "Informe"}
          rows={6}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <p className="mt-2 text-xs text-tenue">
          El almacenamiento de archivos (PDF, imágenes) no está activado en el plan gratuito: el resultado se registra como texto.
        </p>
      </Dialogo>
      <Confirmar
        abierto={dialogo === "publicar"}
        cerrar={() => setDialogo(null)}
        titulo="Publicar al paciente"
        texto="El paciente verá el resultado y tu informe en su historia y recibirá un aviso (sin datos clínicos en el correo). ¿Le has explicado el resultado o es apto para leerlo sin explicación?"
        textoBoton="Publicar"
        cargando={accion.enviando}
        alConfirmar={() => void accion.ejecutar(() => apiSolicitudes.publicar(p.id), "Publicado. El paciente ya puede verlo.")}
      />
    </>
  );
}

function ContenidoExpediente({ x, recargar, citaId }) {
  const avisar = useAvisar();
  const [pestana, setPestana] = useState("historia");
  const [adendaDe, setAdendaDe] = useState(null);
  const [pruebaDe, setPruebaDe] = useState(null);
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState("");
  const p = x.paciente;
  const borradorAbierto = x.actos.find((a) => a.estado === "borrador");

  const nuevo = useAccion(async () => {
    await apiActos.crear(p.id, citaId);
    recargar();
  });
  const adenda = useAccion(async () => {
    await apiActos.adenda(adendaDe, texto);
    avisar("Adenda añadida.");
    setAdendaDe(null);
    setTexto("");
    recargar();
  });
  const prueba = useAccion(async () => {
    await apiSolicitudes.crear({ actoId: pruebaDe, tipo, indicaciones: texto });
    avisar("Prueba solicitada.");
    setPruebaDe(null);
    setTexto("");
    setTipo("");
    recargar();
  });

  return (
    <>
      <EncabezadoPagina
        volver={{ href: "/profesional/pacientes", texto: "Mis pacientes" }}
        titulo={
          <span className="flex items-center gap-3">
            <Avatar nombre={`${p.nombre} ${p.apellidos}`} tamano="lg" />
            <span>
              {p.nombre} {p.apellidos}
              <span className="block text-sm font-normal text-tenue">
                {edad(p.fechaNacimiento)} años · {p.documento}
              </span>
            </span>
          </span>
        }
        acciones={
          <>
            {x.acceso === "excepcional" && <Insignia tono="aviso">Acceso excepcional</Insignia>}
            <BotonEnlace href={`/mensajes?paciente=${p.id}`} variante="secundario" icono={<MessageSquarePlus className="size-4" />}>
              Mensaje
            </BotonEnlace>
            {!borradorAbierto && (
              <Boton icono={<FilePlus2 className="size-4" />} cargando={nuevo.enviando} onClick={() => void nuevo.ejecutar()}>
                Nueva consulta
              </Boton>
            )}
          </>
        }
      />
      {nuevo.error && (
        <div className="mb-4">
          <Aviso tono="peligro">{nuevo.error.message}</Aviso>
        </div>
      )}
      <div className="mb-4">
        <Pestanas
          activa={pestana}
          cambiar={setPestana}
          pestanas={[
            { valor: "historia", texto: "Historia", cuenta: x.actos.length },
            { valor: "pruebas", texto: "Pruebas", cuenta: x.solicitudes.length },
            { valor: "citas", texto: "Citas", cuenta: x.citas.length },
            { valor: "datos", texto: "Datos" },
          ]}
        />
      </div>

      <div className="space-y-4 animate-entrar">
        {pestana === "historia" && (
          <>
            {borradorAbierto && (
              <EditorActo key={borradorAbierto.id} acto={borradorAbierto} alFirmar={() => (avisar("Acto firmado."), recargar())} />
            )}
            {x.actos.filter((a) => a.estado === "firmado").length === 0 && !borradorAbierto && (
              <Vacio titulo="Sin consultas registradas" texto="Empieza una nueva consulta para registrar el acto clínico." />
            )}
            {x.actos
              .filter((a) => a.estado === "firmado")
              .map((a) => (
                <TarjetaActo
                  key={a.id}
                  acto={a}
                  acciones={
                    <>
                      <Boton
                        tamano="sm"
                        variante="secundario"
                        icono={<FlaskConical className="size-3.5" />}
                        onClick={() => setPruebaDe(a.id)}
                      >
                        Pedir prueba
                      </Boton>
                      <Boton tamano="sm" variante="fantasma" icono={<PenLine className="size-3.5" />} onClick={() => setAdendaDe(a.id)}>
                        Adenda
                      </Boton>
                    </>
                  }
                />
              ))}
          </>
        )}
        {pestana === "pruebas" &&
          (x.solicitudes.length ? (
            x.solicitudes.map((s) => <TarjetaPrueba key={s.id} prueba={s} acciones={<AccionesPrueba p={s} recargar={recargar} />} />)
          ) : (
            <Vacio titulo="Sin pruebas solicitadas" texto="Las pruebas se piden desde un acto clínico firmado." />
          ))}
        {pestana === "citas" && (
          <Tarjeta sinRelleno>
            {x.citas.length ? (
              <ul className="divide-y divide-borde">
                {x.citas.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="text-sm font-medium tabular">{formatoFechaHora(c.inicio)}</p>
                      <p className="text-xs text-tenue">
                        {c.servicioNombre} · {c.sedeNombre}
                      </p>
                      {c.motivo && <p className="mt-0.5 text-xs text-suave">Motivo: {c.motivo}</p>}
                    </div>
                    <InsigniaCita estado={c.estado} />
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio titulo="Sin citas contigo" />
            )}
          </Tarjeta>
        )}
        {pestana === "datos" && (
          <Tarjeta titulo="Datos del paciente">
            <Detalles
              filas={[
                { etiqueta: "Nombre", valor: `${p.nombre} ${p.apellidos}` },
                { etiqueta: "DNI / NIE", valor: p.documento },
                { etiqueta: "Fecha de nacimiento", valor: formatoDia(p.fechaNacimiento) },
                { etiqueta: "Teléfono", valor: p.telefono },
                { etiqueta: "Correo", valor: p.email },
                { etiqueta: "Dirección", valor: p.direccion },
                { etiqueta: "Contacto de emergencia", valor: p.contactoEmergencia },
                { etiqueta: "Identidad verificada", valor: p.identidadVerificada ? "Sí" : "Pendiente" },
              ]}
            />
          </Tarjeta>
        )}
      </div>

      <Dialogo
        abierto={!!adendaDe}
        cerrar={() => setAdendaDe(null)}
        titulo="Añadir adenda"
        descripcion="El acto firmado no cambia: la adenda queda debajo, con tu nombre y la fecha."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setAdendaDe(null)}>
              Cancelar
            </Boton>
            <Boton cargando={adenda.enviando} onClick={() => void adenda.ejecutar()}>
              Añadir adenda
            </Boton>
          </>
        }
      >
        <AreaTexto
          etiqueta="Texto de la adenda"
          rows={5}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          error={adenda.error?.campos?.texto ?? adenda.error?.message}
        />
      </Dialogo>
      <Dialogo
        abierto={!!pruebaDe}
        cerrar={() => setPruebaDe(null)}
        titulo="Solicitar prueba"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setPruebaDe(null)}>
              Cancelar
            </Boton>
            <Boton cargando={prueba.enviando} onClick={() => void prueba.ejecutar()}>
              Solicitar
            </Boton>
          </>
        }
      >
        <div className="space-y-4">
          <Campo
            etiqueta="Tipo de prueba"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            placeholder="Ej. Analítica general, radiografía de tórax…"
            error={prueba.error?.campos?.tipo}
            required
          />
          <AreaTexto etiqueta="Indicaciones" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} />
          {prueba.error && !prueba.error.campos && <Aviso tono="peligro">{prueba.error.message}</Aviso>}
        </div>
      </Dialogo>
    </>
  );
}

function Expediente() {
  const { id } = useParams();
  const citaId = useSearchParams().get("cita");
  const d = useDatos(`expediente-${id}`, () => apiPacientes.expediente(id));

  if (d.error?.codigo === "SIN_RELACION")
    return <SinRelacion pacienteId={id} mensaje={d.error.message} alConceder={() => void d.recargar()} />;
  if (d.error) return <EstadoError error={d.error} reintentar={d.recargar} />;
  if (!d.datos) return <Cargando texto="Abriendo expediente…" />;
  return <ContenidoExpediente x={d.datos} recargar={() => void d.recargar()} citaId={citaId} />;
}

export default function PaginaExpediente() {
  return (
    <Suspense>
      <Expediente />
    </Suspense>
  );
}
