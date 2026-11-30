"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck, UserPlus } from "lucide-react";
import { api, ErrorCliente } from "@/lib/api";
import { Aviso, Boton, BotonEnlace, Campo, Casilla } from "@/components/ui/base";
import { esquemaRegistro, erroresPorCampo } from "@/dominio/esquemas";

const VACIO = {
  nombre: "",
  apellidos: "",
  documento: "",
  fechaNacimiento: "",
  telefono: "",
  email: "",
  contrasena: "",
  aceptaPrivacidad: false,
};

export default function PaginaRegistro() {
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(null);
  const cambiar = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    setError("");
    const v = esquemaRegistro.safeParse(f);
    if (!v.success) return setErrores(erroresPorCampo(v.error));
    setErrores({});
    setEnviando(true);
    try {
      const r = await api("/api/registro", "POST", v.data);
      setHecho(r.mensaje);
    } catch (err) {
      if (err instanceof ErrorCliente && err.campos) setErrores(err.campos);
      setError(err instanceof Error ? err.message : "No se ha podido completar el registro.");
    } finally {
      setEnviando(false);
    }
  }

  if (hecho) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-marca-50 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
          <MailCheck className="size-7" aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Revisa tu correo</h1>
        <p className="mt-2 text-sm leading-relaxed text-tenue">{hecho}</p>
        <p className="mt-2 text-sm leading-relaxed text-tenue">Hasta que confirmes el correo no podrás entrar en el área privada.</p>
        <BotonEnlace href="/acceso" className="mt-6 w-full" tamano="lg">
          Ir a la entrada
        </BotonEnlace>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Crear cuenta de paciente</h1>
      <p className="mt-1.5 text-sm text-tenue">Solo te pedimos lo necesario para identificarte y avisarte de tus citas.</p>
      {error && (
        <div className="mt-5">
          <Aviso tono="peligro">{error}</Aviso>
        </div>
      )}
      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Nombre"
            autoComplete="given-name"
            value={f.nombre}
            onChange={cambiar("nombre")}
            error={errores.nombre}
            required
          />
          <Campo
            etiqueta="Apellidos"
            autoComplete="family-name"
            value={f.apellidos}
            onChange={cambiar("apellidos")}
            error={errores.apellidos}
            required
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="DNI o NIE" value={f.documento} onChange={cambiar("documento")} error={errores.documento} required />
          <Campo
            etiqueta="Fecha de nacimiento"
            type="date"
            autoComplete="bday"
            value={f.fechaNacimiento}
            onChange={cambiar("fechaNacimiento")}
            error={errores.fechaNacimiento}
            required
          />
        </div>
        <Campo
          etiqueta="Teléfono"
          type="tel"
          autoComplete="tel"
          value={f.telefono}
          onChange={cambiar("telefono")}
          error={errores.telefono}
          required
        />
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          value={f.email}
          onChange={cambiar("email")}
          error={errores.email}
          required
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          value={f.contrasena}
          onChange={cambiar("contrasena")}
          error={errores.contrasena}
          ayuda="Mínimo 8 caracteres, con letras y números."
          required
        />
        <Casilla
          checked={f.aceptaPrivacidad}
          onChange={(v) => setF((x) => ({ ...x, aceptaPrivacidad: v }))}
          etiqueta={
            <>
              He leído y acepto la{" "}
              <Link href="/privacidad" target="_blank" className="font-medium text-marca-600 underline dark:text-marca-300">
                política de privacidad
              </Link>
            </>
          }
          descripcion="Tus datos se usan solo para tu atención sanitaria. Puedes ejercer tus derechos en cualquier momento."
          error={errores.aceptaPrivacidad}
        />
        <Boton type="submit" className="w-full" tamano="lg" cargando={enviando} icono={<UserPlus className="size-4" />}>
          Crear cuenta
        </Boton>
      </form>
      <p className="mt-8 text-center text-sm text-tenue">
        ¿Ya tienes cuenta?{" "}
        <Link href="/acceso" className="font-semibold text-marca-600 hover:underline dark:text-marca-300">
          Entra
        </Link>
      </p>
    </>
  );
}
