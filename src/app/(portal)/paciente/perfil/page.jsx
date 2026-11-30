"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Clock } from "lucide-react";
import { miCuenta } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { useSesion } from "@/lib/sesion";
import { ErrorCliente } from "@/lib/api";
import { Aviso, Boton, Campo, Detalles, Insignia, Tarjeta } from "@/components/ui/base";
import { ConEstados, Esqueleto } from "@/components/ui/estados";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { esquemaContactoPaciente, erroresPorCampo } from "@/dominio/esquemas";
import { formatoDia } from "@/dominio/fechas";

/** Datos del paciente (Sprint 7): los de contacto los cambia él; los identificativos, la clínica. */
export default function MiPerfil() {
  const d = useDatos("mi-perfil", miCuenta.perfil);
  const { cerrarSesion } = useSesion();
  const avisar = useAvisar();
  const [f, setF] = useState({ email: "", telefono: "", direccion: "", contactoEmergencia: "" });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const p = d.datos?.paciente;
    if (p) setF({ email: p.email, telefono: p.telefono, direccion: p.direccion, contactoEmergencia: p.contactoEmergencia ?? "" });
  }, [d.datos]);

  async function guardar(e) {
    e.preventDefault();
    const v = esquemaContactoPaciente.safeParse(f);
    if (!v.success) return setErrores(erroresPorCampo(v.error));
    setErrores({});
    setError("");
    setGuardando(true);
    try {
      const r = await miCuenta.guardarPerfil(v.data);
      if (r.verificarCorreo) {
        avisar("Correo cambiado. Confirma la nueva dirección para volver a entrar.");
        await cerrarSesion();
        return;
      }
      avisar("Datos guardados.");
      await d.recargar();
    } catch (err) {
      if (err instanceof ErrorCliente && err.campos) setErrores(err.campos);
      setError(err instanceof Error ? err.message : "No se han podido guardar los datos.");
    } finally {
      setGuardando(false);
    }
  }

  const cambiar = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <>
      <EncabezadoPagina titulo="Mis datos" subtitulo="Mantén al día tus datos de contacto para que podamos avisarte de tus citas." />
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-96 rounded-2xl" />}
      >
        {({ paciente: p }) => (
          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <Tarjeta titulo="Datos de contacto" descripcion="Los puedes cambiar tú.">
              <form onSubmit={guardar} noValidate className="space-y-4">
                {error && <Aviso tono="peligro">{error}</Aviso>}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo
                    etiqueta="Correo electrónico"
                    type="email"
                    value={f.email}
                    onChange={cambiar("email")}
                    error={errores.email}
                    ayuda="Si lo cambias, tendrás que confirmarlo de nuevo."
                    required
                  />
                  <Campo
                    etiqueta="Teléfono"
                    type="tel"
                    value={f.telefono}
                    onChange={cambiar("telefono")}
                    error={errores.telefono}
                    required
                  />
                </div>
                <Campo etiqueta="Dirección" value={f.direccion} onChange={cambiar("direccion")} error={errores.direccion} required />
                <Campo
                  etiqueta="Contacto de emergencia"
                  value={f.contactoEmergencia}
                  onChange={cambiar("contactoEmergencia")}
                  error={errores.contactoEmergencia}
                  ayuda="Nombre y teléfono de una persona de confianza (opcional)."
                />
                <div className="flex justify-end">
                  <Boton type="submit" cargando={guardando}>
                    Guardar cambios
                  </Boton>
                </div>
              </form>
            </Tarjeta>
            <Tarjeta
              titulo="Datos identificativos"
              descripcion="Para cambiarlos, pásate por la clínica con tu documento."
              acciones={
                p.identidadVerificada ? (
                  <Insignia tono="exito">
                    <BadgeCheck className="size-3" /> Verificada
                  </Insignia>
                ) : (
                  <Insignia tono="aviso">
                    <Clock className="size-3" /> Pendiente
                  </Insignia>
                )
              }
            >
              <Detalles
                filas={[
                  { etiqueta: "Nombre", valor: p.nombre },
                  { etiqueta: "Apellidos", valor: p.apellidos },
                  { etiqueta: "DNI / NIE", valor: p.documento },
                  { etiqueta: "Fecha de nacimiento", valor: formatoDia(p.fechaNacimiento) },
                ]}
              />
              {!p.identidadVerificada && (
                <p className="mt-4 text-xs leading-relaxed text-tenue">
                  En tu primera visita confirmaremos en persona que esta cuenta es tuya.
                </p>
              )}
            </Tarjeta>
          </div>
        )}
      </ConEstados>
    </>
  );
}
