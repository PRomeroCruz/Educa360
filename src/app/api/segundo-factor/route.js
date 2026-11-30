import { toDataURL } from "qrcode";
import { ruta, cuerpo, ErrorApi } from "@/servidor/errores";
import { obtenerSesion } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { generarSecreto, uriOtpauth, verificarCodigo } from "@/servidor/totp";
import { generarRespaldo, buscarRespaldo, respaldoRestantes, PATRON_RESPALDO } from "@/servidor/respaldo";
import { limitar, ipDe } from "@/servidor/limites";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { auditar } from "@/servidor/auditoria";
import { ahora } from "@/servidor/utilidades";
import { esquemaCodigoTotp } from "@/dominio/esquemas";

/**
 * Segundo factor con app de códigos temporales (Sprint 5).
 * El secreto y los códigos de respaldo viven en `segundo_factor/{uid}`, que las
 * reglas no dejan leer a nadie desde el navegador: solo el servidor lo usa.
 */

const MAX_FALLOS = 5;
const BLOQUEO_MS = 5 * 60_000;

/** Estado del segundo factor y, si aún no está activado, los datos para darlo de alta. */
export const GET = ruta(async (req) => {
  const s = await obtenerSesion(req);
  if (!s.segundoFactor.requerido) return { requerido: false, configurado: false };

  const ref = db.collection("segundo_factor").doc(s.uid);
  const snap = await ref.get();
  if (snap.get("activo") === true) return { requerido: true, configurado: true };

  let secreto = snap.get("secreto");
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

/**
 * Comprueba el código (de la aplicación o de respaldo). Si es correcto, marca
 * este inicio de sesión como verificado. La primera vez devuelve los códigos de
 * respaldo, que solo se muestran en ese momento.
 */
export const POST = ruta(async (req) => {
  const s = await obtenerSesion(req);
  if (!s.segundoFactor.requerido) throw new ErrorApi("PROHIBIDO", "Tu perfil no usa segundo factor.");
  // Además del bloqueo por cuenta, un tope por conexión contra ataques a muchas cuentas.
  await limitar(`2fa:ip:${ipDe(req)}`, { max: 30, ventanaMs: 15 * 60_000 });
  const { codigo } = await cuerpo(req, esquemaCodigoTotp);
  const esRespaldo = PATRON_RESPALDO.test(codigo) && !/^\d{6}$/.test(codigo);

  const ref = db.collection("segundo_factor").doc(s.uid);

  // Todo en una transacción: un código de respaldo no puede usarse dos veces
  // aunque lleguen dos peticiones a la vez.
  const resultado = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const secreto = snap.get("secreto");
    if (!secreto) throw new ErrorApi("CONFLICTO", "Primero configura la aplicación de códigos.");

    const bloqueadoHasta = snap.get("bloqueadoHasta")?.toMillis?.() ?? 0;
    if (bloqueadoHasta > Date.now()) {
      throw new ErrorApi("DEMASIADAS_PETICIONES", "Demasiados intentos. Espera unos minutos y vuelve a probar.");
    }

    const activo = snap.get("activo") === true;
    const guardados = snap.get("respaldo") ?? [];
    let correcto = false;
    let posicion = -1;

    if (esRespaldo) {
      // Los códigos de respaldo solo existen cuando el segundo factor ya está activo.
      posicion = activo ? buscarRespaldo(s.uid, codigo, guardados) : -1;
      correcto = posicion >= 0;
    } else {
      correcto = verificarCodigo(secreto, codigo);
    }

    if (!correcto) {
      const fallos = (snap.get("fallos") ?? 0) + 1;
      tx.update(ref, {
        fallos: fallos >= MAX_FALLOS ? 0 : fallos,
        ...(fallos >= MAX_FALLOS ? { bloqueadoHasta: new Date(Date.now() + BLOQUEO_MS) } : {}),
      });
      return { correcto: false };
    }

    const cambios = { activo: true, fallos: 0, ultimoUsoEn: ahora() };
    let nuevosCodigos = null;
    let restantes = respaldoRestantes(guardados);

    if (esRespaldo) {
      const lista = guardados.map((g, i) => (i === posicion ? { ...g, usadoEn: new Date() } : g));
      cambios.respaldo = lista;
      restantes = respaldoRestantes(lista);
    } else if (!activo || guardados.length === 0) {
      // Primera activación (o cuenta sin códigos): se crean y se enseñan una vez.
      const nuevos = generarRespaldo(s.uid);
      cambios.respaldo = nuevos.guardados;
      cambios.respaldoCreadoEn = ahora();
      nuevosCodigos = nuevos.codigos;
      restantes = nuevos.codigos.length;
    }

    tx.update(ref, cambios);
    return { correcto: true, primeraVez: !activo, nuevosCodigos, restantes };
  });

  if (!resultado.correcto) {
    throw new ErrorApi(
      "DATOS_NO_VALIDOS",
      esRespaldo ? "Ese código de respaldo no es válido o ya se ha usado." : "El código no es correcto o ha caducado.",
      { codigo: "Código incorrecto." },
    );
  }

  // mfaAt >= auth_time ⇒ este inicio de sesión ha pasado el segundo factor.
  await adminAuth.setCustomUserClaims(s.uid, { rol: s.rol, mfaAt: Math.floor(Date.now() / 1000) + 1 });

  if (resultado.primeraVez) await auditar(s, { accion: "segundo_factor_activado", recurso: "cuenta", recursoId: s.uid });
  if (esRespaldo) {
    await auditar(s, { accion: "codigo_respaldo_usado", recurso: "cuenta", recursoId: s.uid });
    await enviarCorreo({ para: s.email, ...plantillas.codigoRespaldoUsado(resultado.restantes) });
  }

  return {
    ok: true,
    restantes: resultado.restantes,
    ...(resultado.nuevosCodigos ? { codigosRespaldo: resultado.nuevosCodigos } : {}),
  };
});
