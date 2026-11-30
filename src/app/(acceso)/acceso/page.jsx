"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { api } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { Aviso, Boton, Campo } from "@/components/ui/base";
import { destinoTrasLogin } from "@/dominio/roles";
import { esquemaLogin, erroresPorCampo } from "@/dominio/esquemas";
import { Clock, Eye, EyeOff, LogIn } from "lucide-react";
import { CuentasDemo } from "@/components/demo";

const MOTIVOS = {
  caducada: "Tu sesión ha caducado por seguridad. Vuelve a entrar para continuar donde estabas.",
  inactividad: "Hemos cerrado tu sesión tras 30 minutos sin actividad, para proteger tus datos.",
};

function FormularioAcceso() {
  const router = useRouter();
  const params = useSearchParams();
  const { refrescar, estado } = useSesion();
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [ver, setVer] = useState(false);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const motivo = MOTIVOS[params.get("motivo") ?? ""];
  const volver = params.get("volver");

  // Si ya hay sesión abierta, al portal.
  useEffect(() => {
    if (estado.tipo === "autenticado" && !enviando) router.replace(destinoTrasLogin(estado.perfil.rol, volver));
  }, [estado, enviando, router, volver]);

  async function entrar(e) {
    e.preventDefault();
    setError("");
    const v = esquemaLogin.safeParse({ email, contrasena });
    if (!v.success) return setErrores(erroresPorCampo(v.error));
    setErrores({});
    setEnviando(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, v.data.email, v.data.contrasena);
      if (!cred.user.emailVerified) {
        router.replace("/verificar-correo");
        return;
      }
      const perfil = await refrescar();
      if (!perfil) {
        await signOut(auth);
        setError("Tu cuenta no está disponible. Si crees que es un error, contacta con la clínica.");
        return;
      }
      void api("/api/sesion", "POST").catch(() => undefined);
      if (perfil.segundoFactor.requerido) {
        router.replace(`/segundo-factor${volver ? `?volver=${encodeURIComponent(volver)}` : ""}`);
      } else {
        router.replace(destinoTrasLogin(perfil.rol, volver));
      }
    } catch (err) {
      const codigo = err.code ?? "";
      // Mismo mensaje para correo inexistente y contraseña incorrecta (Sprint 5).
      setError(
        codigo === "auth/too-many-requests"
          ? "Has hecho demasiados intentos. Espera unos minutos o recupera tu contraseña."
          : codigo === "auth/network-request-failed"
            ? "No hay conexión. Comprueba tu red e inténtalo de nuevo."
            : codigo === "auth/user-disabled"
              ? "Esta cuenta está desactivada. Contacta con la clínica."
              : "El correo o la contraseña no son correctos.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Entrar en Educa360</h1>
      <p className="mt-1.5 text-sm text-tenue">Accede con el correo y la contraseña de tu cuenta.</p>

      <div className="mt-6 space-y-4">
        {motivo && (
          <Aviso tono="aviso" icono={<Clock className="size-4" />}>
            {motivo}
          </Aviso>
        )}
        {error && <Aviso tono="peligro">{error}</Aviso>}
      </div>

      <form onSubmit={entrar} noValidate className="mt-6 space-y-4">
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errores.email}
          required
          autoFocus
        />
        <div className="relative">
          <Campo
            etiqueta="Contraseña"
            type={ver ? "text" : "password"}
            autoComplete="current-password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            error={errores.contrasena}
            className="pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setVer((v) => !v)}
            className="absolute right-2 top-[30px] rounded-lg p-1.5 text-tenue hover:text-texto"
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <div className="flex justify-end">
          <Link href="/recuperar" className="text-xs font-semibold text-marca-600 hover:underline dark:text-marca-300">
            ¿Has olvidado la contraseña?
          </Link>
        </div>
        <Boton type="submit" className="w-full" tamano="lg" cargando={enviando} icono={<LogIn className="size-4" />}>
          {enviando ? "Comprobando…" : "Entrar"}
        </Boton>
      </form>

      <p className="mt-8 text-center text-sm text-tenue">
        ¿Eres paciente y aún no tienes cuenta?{" "}
        <Link href="/registro" className="font-semibold text-marca-600 hover:underline dark:text-marca-300">
          Regístrate
        </Link>
      </p>
      <CuentasDemo
        elegir={(e, c) => {
          setEmail(e);
          setContrasena(c);
          setErrores({});
          setError("");
        }}
      />
    </>
  );
}

export default function PaginaAcceso() {
  return (
    <Suspense>
      <FormularioAcceso />
    </Suspense>
  );
}
