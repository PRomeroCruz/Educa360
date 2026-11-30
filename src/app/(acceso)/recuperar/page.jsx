"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, MailCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Aviso, Boton, Campo } from "@/components/ui/base";
import { esquemaSoloEmail, erroresPorCampo } from "@/dominio/esquemas";

export default function PaginaRecuperar() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [campo, setCampo] = useState();
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function enviar(e) {
    e.preventDefault();
    const v = esquemaSoloEmail.safeParse({ email });
    if (!v.success) return setCampo(erroresPorCampo(v.error).email);
    setCampo(undefined);
    setError("");
    setEnviando(true);
    try {
      const r = await api("/api/recuperar", "POST", v.data);
      setMensaje(r.mensaje);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido enviar el correo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <Link href="/acceso" className="mb-6 inline-flex items-center gap-1 text-xs font-medium text-tenue hover:text-texto">
        <ChevronLeft className="size-3.5" aria-hidden /> Volver a la entrada
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Recuperar el acceso</h1>
      <p className="mt-1.5 text-sm text-tenue">Escribe tu correo y te enviaremos un enlace para elegir una contraseña nueva.</p>
      <div className="mt-6 space-y-4">
        {mensaje && (
          <Aviso tono="exito" icono={<MailCheck className="size-4" />}>
            {mensaje}
          </Aviso>
        )}
        {error && <Aviso tono="peligro">{error}</Aviso>}
      </div>
      <form onSubmit={enviar} noValidate className="mt-6 space-y-4">
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={campo}
          required
          autoFocus
        />
        <Boton type="submit" className="w-full" tamano="lg" cargando={enviando}>
          Enviar enlace
        </Boton>
      </form>
    </>
  );
}
