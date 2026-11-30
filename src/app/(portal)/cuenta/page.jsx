"use client";

import { useState } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { KeyRound, LogOut, Monitor, Moon, RefreshCw, ShieldCheck, Sun } from "lucide-react";
import { auth } from "@/lib/firebase";
import { usePerfil, useSesion } from "@/lib/sesion";
import { useTema } from "@/lib/tema";
import { Aviso, Avatar, Boton, Campo, Detalles, Insignia, Tarjeta, cx } from "@/components/ui/base";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { Confirmar, Dialogo } from "@/components/ui/dialogo";
import { CodigosRespaldo } from "@/components/codigos-respaldo";
import { api, ErrorCliente } from "@/lib/api";
import { contrasena as esquemaContrasena } from "@/dominio/esquemas";
import { NOMBRE_ROL } from "@/dominio/roles";

/** Perfil de la cuenta, seguridad y preferencias (común a todos los perfiles). */
export default function Cuenta() {
  const perfil = usePerfil();
  const { cerrarSesion, refrescar } = useSesion();
  const avisar = useAvisar();
  const [tema, cambiarTema] = useTema();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [error, setError] = useState("");
  const [cambiando, setCambiando] = useState(false);
  const [confirmarRespaldo, setConfirmarRespaldo] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [codigosNuevos, setCodigosNuevos] = useState(null);

  async function renovarCodigos() {
    setGenerando(true);
    try {
      const r = await api("/api/segundo-factor/respaldo", "POST");
      setConfirmarRespaldo(false);
      setCodigosNuevos(r.codigos);
      void refrescar();
    } catch (err) {
      avisar(err instanceof ErrorCliente ? err.message : "No se han podido generar los códigos.", "error");
    } finally {
      setGenerando(false);
    }
  }

  async function cambiarContrasena(e) {
    e.preventDefault();
    setError("");
    const v = esquemaContrasena.safeParse(nueva);
    if (!v.success) return setError(v.error.issues[0]?.message ?? "Contraseña no válida.");
    const u = auth.currentUser;
    if (!u?.email) return;
    setCambiando(true);
    try {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, actual));
      await updatePassword(u, nueva);
      setActual("");
      setNueva("");
      avisar("Contraseña cambiada.");
    } catch (err) {
      const codigo = err.code ?? "";
      setError(
        codigo.includes("wrong-password") || codigo.includes("invalid-credential")
          ? "La contraseña actual no es correcta."
          : "No se ha podido cambiar la contraseña.",
      );
    } finally {
      setCambiando(false);
    }
  }

  const temas = [
    { v: "claro", t: "Claro", i: Sun },
    { v: "oscuro", t: "Oscuro", i: Moon },
    { v: "sistema", t: "Como el sistema", i: Monitor },
  ];

  return (
    <>
      <EncabezadoPagina titulo="Mi cuenta" subtitulo="Datos de acceso, seguridad y preferencias." />
      <Confirmar
        abierto={confirmarRespaldo}
        cerrar={() => setConfirmarRespaldo(false)}
        titulo="¿Generar códigos de respaldo nuevos?"
        texto="Los códigos que tengas ahora dejarán de funcionar."
        textoBoton="Generar"
        cargando={generando}
        alConfirmar={renovarCodigos}
      />
      <Dialogo
        abierto={!!codigosNuevos}
        cerrar={() => setCodigosNuevos(null)}
        titulo="Tus nuevos códigos de respaldo"
        descripcion="Guárdalos en un lugar seguro. Cada uno sirve una vez y no volverán a mostrarse."
        pie={<Boton onClick={() => setCodigosNuevos(null)}>Ya los he guardado</Boton>}
      >
        {codigosNuevos && <CodigosRespaldo codigos={codigosNuevos} email={perfil.email} />}
      </Dialogo>
      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="Perfil">
          <div className="mb-5 flex items-center gap-4">
            <Avatar nombre={perfil.nombre} tamano="lg" />
            <div>
              <p className="font-semibold">{perfil.nombre}</p>
              <p className="text-sm text-tenue">{NOMBRE_ROL[perfil.rol]}</p>
            </div>
          </div>
          <Detalles
            filas={[
              { etiqueta: "Correo de acceso", valor: perfil.email },
              { etiqueta: "Correo confirmado", valor: perfil.emailVerificado ? "Sí" : "No" },
            ]}
          />
          <Boton className="mt-5" variante="secundario" icono={<LogOut className="size-4" />} onClick={() => void cerrarSesion()}>
            Cerrar sesión
          </Boton>
        </Tarjeta>

        <Tarjeta titulo="Seguridad">
          <div className="mb-5 flex items-center justify-between rounded-xl bg-superficie-2 px-4 py-3">
            <div className="flex items-center gap-3">
              <ShieldCheck className="size-5 text-marca-600 dark:text-marca-300" aria-hidden />
              <div>
                <p className="text-sm font-medium">Verificación en dos pasos</p>
                <p className="text-xs text-tenue">
                  {perfil.segundoFactor.requerido
                    ? "Obligatoria para tu perfil (acceso a información clínica)."
                    : "Tu perfil no la necesita."}
                </p>
              </div>
            </div>
            {perfil.segundoFactor.requerido &&
              (perfil.segundoFactor.configurado ? <Insignia tono="exito">Activa</Insignia> : <Insignia tono="aviso">Pendiente</Insignia>)}
          </div>
          {perfil.segundoFactor.configurado && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borde px-4 py-3">
              <div>
                <p className="text-sm font-medium">Códigos de respaldo</p>
                <p className={cx("text-xs", perfil.segundoFactor.respaldoRestantes <= 2 ? "text-amber-700 dark:text-amber-400" : "text-tenue")}>
                  {perfil.segundoFactor.respaldoRestantes === 0
                    ? "No te queda ninguno. Genera códigos nuevos por si pierdes el móvil."
                    : `Te quedan ${perfil.segundoFactor.respaldoRestantes} para entrar si pierdes el móvil.`}
                </p>
              </div>
              <Boton variante="secundario" tamano="sm" icono={<RefreshCw className="size-4" />} onClick={() => setConfirmarRespaldo(true)}>
                Generar nuevos
              </Boton>
            </div>
          )}
          <form onSubmit={cambiarContrasena} noValidate className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <KeyRound className="size-4" aria-hidden /> Cambiar contraseña
            </p>
            {error && <Aviso tono="peligro">{error}</Aviso>}
            <Campo
              etiqueta="Contraseña actual"
              type="password"
              autoComplete="current-password"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              required
            />
            <Campo
              etiqueta="Nueva contraseña"
              type="password"
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              ayuda="Mínimo 8 caracteres, con letras y números."
              required
            />
            <Boton type="submit" cargando={cambiando} disabled={!actual || !nueva}>
              Cambiar contraseña
            </Boton>
          </form>
        </Tarjeta>

        <Tarjeta titulo="Apariencia">
          <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
            {temas.map(({ v, t, i: Icono }) => (
              <button
                key={v}
                role="radio"
                aria-checked={tema === v}
                onClick={() => cambiarTema(v)}
                className={cx(
                  "flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-xs font-medium transition-colors",
                  tema === v
                    ? "border-marca-500 bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-200"
                    : "border-borde hover:bg-superficie-2",
                )}
              >
                <Icono className="size-5" aria-hidden />
                {t}
              </button>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Tus datos y tus derechos">
          <p className="text-sm leading-relaxed text-suave">
            Puedes pedir el acceso, la rectificación, la supresión, la limitación o la portabilidad de tus datos, y oponerte a su
            tratamiento, escribiendo al delegado de protección de datos de la clínica. La historia clínica se conserva durante el tiempo que
            exige la ley sanitaria.
          </p>
          <p className="mt-3 text-xs text-tenue">Entorno de prácticas: todos los datos son ficticios.</p>
        </Tarjeta>
      </div>
    </>
  );
}
