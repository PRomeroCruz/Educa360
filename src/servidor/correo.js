import "server-only";
import { db } from "./firebase";
import { ahora } from "./utilidades";

/**
 * Envío de correo. Regla del producto (Sprints 7 y 10): los avisos NUNCA llevan
 * contenido clínico, ni motivo, ni especialidad, ni nombre de prueba.
 *
 * - Con SMTP configurado (.env.local) se envía de verdad con Nodemailer.
 * - Sin SMTP (desarrollo), se guarda en la colección `correos` y se puede leer
 *   en /dev/correos. Así se revisa el texto literal de cada aviso.
 */
export async function enviarCorreo(c) {
  const texto = `${c.texto}\n\n— Educa360\nEste mensaje es automático; no respondas a esta dirección.`;
  await db.collection("correos").add({ ...c, texto, enviadoEn: ahora(), via: process.env.SMTP_HOST ? "smtp" : "bandeja" });

  if (process.env.SMTP_HOST) {
    const { createTransport } = await import("nodemailer");
    const transporte = createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transporte.sendMail({
      from: process.env.SMTP_FROM || "Educa360 <no-responder@educa360.test>",
      to: c.para,
      subject: c.asunto,
      text: texto,
    });
  } else {
    console.info(`[correo] Para: ${c.para} · ${c.asunto}`);
  }
}

const URL_APP = process.env.NEXT_PUBLIC_URL_APP || "http://localhost:3000";

/** Plantillas de los avisos: sin ningún dato clínico. */
export const plantillas = {
  citaConfirmada: (fecha, sede) => ({
    asunto: "Tu cita en Educa360",
    texto: `Tienes una cita el ${fecha} en ${sede}.\nPuedes consultarla, moverla o cancelarla en ${URL_APP}/paciente/citas`,
  }),
  recordatorioCita: (fecha, sede) => ({
    asunto: "Recordatorio: tienes cita mañana",
    texto: `Te recordamos tu cita del ${fecha} en ${sede}.\nSi no puedes acudir, cámbiala o cancélala en ${URL_APP}/paciente/citas para dejar el hueco a otra persona.`,
  }),
  citaCancelada: (fecha) => ({
    asunto: "Cita cancelada",
    texto: `Tu cita del ${fecha} ha sido cancelada.\nPuedes pedir otra en ${URL_APP}/paciente/citas/nueva`,
  }),
  citaMovida: (fecha, sede) => ({
    asunto: "Tu cita ha cambiado",
    texto: `Tu cita ha cambiado al ${fecha} en ${sede}.\nDetalles en ${URL_APP}/paciente/citas`,
  }),
  resultadoDisponible: () => ({
    asunto: "Tienes información nueva en Educa360",
    texto: `Hay información nueva disponible en tu historia.\nEntra en ${URL_APP}/paciente/historia para consultarla.`,
  }),
  mensajeNuevo: () => ({
    asunto: "Tienes un mensaje nuevo",
    texto: `Tienes un mensaje nuevo en Educa360.\nLéelo en ${URL_APP}/mensajes\n\nRecuerda: la mensajería no es un canal de urgencias. Si es urgente, llama al 112.`,
  }),
  accesoExcepcional: () => ({
    asunto: "Aviso de acceso a tu historia",
    texto: `Un profesional ha accedido a tu historia de forma excepcional y ha dejado registrado el motivo.\nPuedes verlo en ${URL_APP}/paciente/accesos`,
  }),
  verificarCorreo: (enlace) => ({
    asunto: "Confirma tu correo en Educa360",
    texto: `Para activar tu cuenta, abre este enlace:\n${enlace}\n\nSi no has creado una cuenta, ignora este mensaje.`,
  }),
  intentoRegistroDuplicado: () => ({
    asunto: "Intento de registro con tu correo",
    texto: `Alguien ha intentado crear una cuenta en Educa360 con este correo, que ya tiene una.\nSi has sido tú y no recuerdas la contraseña, recupérala en ${URL_APP}/recuperar`,
  }),
  codigoRespaldoUsado: (restantes) => ({
    asunto: "Se ha usado un código de respaldo",
    texto: `Se acaba de entrar en tu cuenta de Educa360 con un código de respaldo. Te quedan ${restantes}.\nSi no has sido tú, cambia tu contraseña en ${URL_APP}/cuenta y avisa a la clínica.`,
  }),
  recuperarContrasena: (enlace) => ({
    asunto: "Recupera tu contraseña de Educa360",
    texto: `Para elegir una contraseña nueva, abre este enlace:\n${enlace}\n\nSi no lo has pedido tú, ignora este mensaje.`,
  }),
};
