import { ruta, cuerpo } from "@/servidor/errores";
import { adminAuth } from "@/servidor/firebase";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { esquemaSoloEmail } from "@/dominio/esquemas";

/**
 * Recuperación de acceso por correo (Sprint 5). El mensaje es idéntico exista o
 * no la cuenta: así nadie puede averiguar qué personas tienen cuenta en la clínica.
 */
export const POST = ruta(async (req) => {
  const { email } = await cuerpo(req, esquemaSoloEmail);
  const usuario = await adminAuth.getUserByEmail(email).catch(() => null);
  if (usuario && !usuario.disabled) {
    const enlace = await adminAuth.generatePasswordResetLink(email);
    await enviarCorreo({ para: email, ...plantillas.recuperarContrasena(enlace) });
  }
  return {
    ok: true,
    mensaje: "Si ese correo tiene una cuenta, recibirás un enlace para elegir una contraseña nueva en unos minutos.",
  };
});
