"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCheck, FileText, UserX, X } from "lucide-react";
import { citas as apiCitas } from "@/lib/datos";
import { useAccion } from "@/lib/usar-datos";
import { usePerfil } from "@/lib/sesion";
import { Aviso, Boton, Detalles, AreaTexto } from "@/components/ui/base";
import { Dialogo } from "@/components/ui/dialogo";
import { useAvisar } from "@/components/ui/pagina";
import { InsigniaCita } from "@/components/dominio";
import { SelectorHuecos } from "@/components/selector-huecos";
import { diaLocal, formatoFechaLarga, formatoHora } from "@/dominio/fechas";

const ANTELACION_H = 24;

/**
 * Detalle de una cita con las acciones que le corresponden a cada perfil.
 * El servidor vuelve a comprobar cada acción; aquí solo se ofrecen las posibles.
 */
export function DetalleCita({ cita, cerrar, alCambiar, catalogo }) {
  const perfil = usePerfil();
  const router = useRouter();
  const avisar = useAvisar();
  const [modo, setModo] = useState("ver");
  const [motivo, setMotivo] = useState("");
  const [hueco, setHueco] = useState(null);
  const accion = useAccion(async (f, texto) => {
    await f();
    avisar(texto);
    alCambiar();
    salir();
  });

  function salir() {
    setModo("ver");
    setMotivo("");
    setHueco(null);
    accion.setError(null);
    cerrar();
  }

  if (!cita) return null;
  const activa = cita.estado === "pendiente" || cita.estado === "confirmada";
  const horas = (new Date(cita.inicio).getTime() - Date.now()) / 3_600_000;
  const empezada = horas <= 0;
  const esPaciente = perfil.rol === "paciente";
  const esAdmin = perfil.rol === "administracion";
  const pacientePuedeCambiar = esPaciente && horas >= ANTELACION_H;
  const puedeCancelar = activa && (esAdmin || pacientePuedeCambiar);
  const puedeMover = activa && (esAdmin || pacientePuedeCambiar) && !!catalogo;

  return (
    <Dialogo
      abierto={!!cita}
      cerrar={salir}
      titulo={modo === "mover" ? "Cambiar la cita" : modo === "cancelar" ? "Cancelar la cita" : "Detalle de la cita"}
      ancho={modo === "mover" ? "lg" : "md"}
      pie={
        modo === "ver" ? (
          <>
            {perfil.rol === "profesional" && (
              <Boton
                variante="secundario"
                icono={<FileText className="size-4" />}
                onClick={() => router.push(`/profesional/pacientes/${cita.pacienteId}?cita=${cita.id}`)}
              >
                Abrir expediente
              </Boton>
            )}
            {activa && empezada && !esPaciente && (
              <>
                <Boton
                  variante="secundario"
                  icono={<UserX className="size-4" />}
                  cargando={accion.enviando}
                  onClick={() => void accion.ejecutar(() => apiCitas.asistencia(cita.id, "no_presentado"), "Marcada como no presentado.")}
                >
                  No se presentó
                </Boton>
                <Boton
                  icono={<CheckCheck className="size-4" />}
                  cargando={accion.enviando}
                  onClick={() => void accion.ejecutar(() => apiCitas.asistencia(cita.id, "atendida"), "Asistencia registrada.")}
                >
                  Atendida
                </Boton>
              </>
            )}
            {esAdmin && cita.estado === "pendiente" && (
              <Boton cargando={accion.enviando} onClick={() => void accion.ejecutar(() => apiCitas.confirmar(cita.id), "Cita confirmada.")}>
                Confirmar
              </Boton>
            )}
            {puedeMover && (
              <Boton variante="secundario" icono={<CalendarClock className="size-4" />} onClick={() => setModo("mover")}>
                Cambiar fecha
              </Boton>
            )}
            {puedeCancelar && (
              <Boton variante="peligro" icono={<X className="size-4" />} onClick={() => setModo("cancelar")}>
                Cancelar cita
              </Boton>
            )}
          </>
        ) : modo === "cancelar" ? (
          <>
            <Boton variante="secundario" onClick={() => setModo("ver")}>
              Volver
            </Boton>
            <Boton
              variante="peligro"
              cargando={accion.enviando}
              onClick={() => void accion.ejecutar(() => apiCitas.cancelar(cita.id, motivo), "Cita cancelada. Se ha avisado al paciente.")}
            >
              Sí, cancelar
            </Boton>
          </>
        ) : (
          <>
            <Boton variante="secundario" onClick={() => setModo("ver")}>
              Volver
            </Boton>
            <Boton
              disabled={!hueco}
              cargando={accion.enviando}
              onClick={() =>
                hueco &&
                void accion.ejecutar(() => apiCitas.mover(cita.id, hueco.inicio, hueco.sedeId), "Cita cambiada. Se ha avisado al paciente.")
              }
            >
              Confirmar cambio
            </Boton>
          </>
        )
      }
    >
      {accion.error && (
        <div className="mb-4">
          <Aviso tono="peligro">{accion.error.message}</Aviso>
        </div>
      )}
      {modo === "ver" && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3 rounded-xl bg-superficie-2 px-4 py-3">
            <div>
              <p className="text-sm font-semibold capitalize">{formatoFechaLarga(cita.inicio)}</p>
              <p className="text-sm text-suave tabular">
                {formatoHora(cita.inicio)} – {formatoHora(cita.fin)}
              </p>
            </div>
            <InsigniaCita estado={cita.estado} />
          </div>
          <Detalles
            filas={[
              ...(esPaciente ? [] : [{ etiqueta: "Paciente", valor: cita.pacienteNombre }]),
              { etiqueta: "Profesional", valor: cita.profesionalNombre },
              { etiqueta: "Servicio", valor: cita.servicioNombre },
              { etiqueta: "Sede", valor: cita.sedeNombre },
              ...(cita.motivo !== undefined ? [{ etiqueta: "Motivo de la consulta", valor: cita.motivo || "Sin indicar" }] : []),
            ]}
          />
          {esPaciente && activa && !pacientePuedeCambiar && (
            <Aviso tono="info">Faltan menos de {ANTELACION_H} h: para cambiar o cancelar esta cita, llama a la clínica.</Aviso>
          )}
        </div>
      )}
      {modo === "cancelar" && (
        <div className="space-y-4">
          <p className="text-sm text-suave">
            Vas a cancelar la cita del <strong className="text-texto">{formatoFechaLarga(cita.inicio)}</strong> a las{" "}
            {formatoHora(cita.inicio)}. El hueco quedará libre para otra persona y se avisará por correo.
          </p>
          <AreaTexto etiqueta="Motivo (opcional)" rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} />
        </div>
      )}
      {modo === "mover" && catalogo && (
        <SelectorHuecos
          profesionalId={cita.profesionalId}
          sedes={catalogo.sedes}
          elegido={hueco}
          elegir={setHueco}
          inicial={diaLocal(new Date(cita.inicio))}
        />
      )}
    </Dialogo>
  );
}
