import { toDataURL } from "qrcode";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { obtenerSesion } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { generarSecreto, uriOtpauth, verificarCodigo } from "@/servidor/totp";
import { auditar } from "@/servidor/auditoria";
import { ahora } from "@/servidor/utilidades";
import { esquemaCodigoTotp } from "@/dominio/esquemas";

/**
 * Segundo factor con app de códigos temporales (Sprint 5).
 * El secreto vive en `segundo_factor/{uid}`, que las reglas no dejan leer a nadie
 * desde el navegador: solo el servidor lo usa.
 */

/** Estado del segundo factor y, si aún no está activado, los datos para darlo de alta. */
export const GET = ruta(async (req) => {
  const s = await obtenerSesion(req);
  if (!s.segundoFactor.requerido) return { requerido: false, configurado: false };

  const ref = db.collection("segundo_factor").doc(s.uid);
  const snap = await ref.get();
  if (snap.get("activo") === true) return { requerido: true, configurado: true };

  let secreto = snap.get("secreto") as string | undefined;
  if (!secreto) {
    secreto = generarSecreto();
    await ref.set({ secreto, activo: false, creadoEn: ahora() });
  }
  const uri = uriOtpauth(secreto, s.email);
  return {
    requerido: true,
    configurado: false,
    alta: { secreto: secreto.replace(/(.{4})/g, "$1 ").trim(), qr: await toDataURL(uri, { margin: 1, width: 220 }) },
  };
});

/** Comprueba el código. Si es correcto, marca este inicio de sesión como verificado. */
export const POST = ruta(async (req) => {
  const s = await obtenerSesion(req);
  if (!s.segundoFactor.requerido) throw new ErrorApi("PROHIBIDO", "Tu perfil no usa segundo factor.");
  const { codigo } = await cuerpo(req, esquemaCodigoTotp);

  const ref = db.collection("segundo_factor").doc(s.uid);
  const snap = await ref.get();
  const secreto = snap.get("secreto") as string | undefined;
  if (!secreto) throw new ErrorApi("CONFLICTO", "Primero configura la aplicación de códigos.");

  // Límite de intentos: 5 fallos seguidos bloquean 5 minutos.
  const fallos = (snap.get("fallos") as number | undefined) ?? 0;
  const bloqueadoHasta = snap.get("bloqueadoHasta")?.toMillis?.() ?? 0;
  if (bloqueadoHasta > Date.now()) {
    throw new ErrorApi("PROHIBIDO", "Demasiados intentos. Espera unos minutos y vuelve a probar.");
  }

  if (!verificarCodigo(secreto, codigo)) {
    const nuevos = fallos + 1;
    await ref.update({
      fallos: nuevos >= 5 ? 0 : nuevos,
      ...(nuevos >= 5 ? { bloqueadoHasta: new Date(Date.now() + 5 * 60_000) } : {}),
    });
    throw new ErrorApi("DATOS_NO_VALIDOS", "El código no es correcto o ha caducado.", { codigo: "Código incorrecto." });
  }

  const primeraVez = snap.get("activo") !== true;
  await ref.update({ activo: true, fallos: 0, ultimoUsoEn: ahora() });
  // mfaAt >= auth_time ⇒ este inicio de sesión ha pasado el segundo factor.
  await adminAuth.setCustomUserClaims(s.uid, { rol: s.rol, mfaAt: Math.floor(Date.now() / 1000) + 1 });
  if (primeraVez) await auditar(s, { accion: "segundo_factor_activado", recurso: "cuenta", recursoId: s.uid });
  return { ok: true };
});
