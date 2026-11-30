import { ruta, cuerpo } from "@/servidor/errores";
import { adminAuth, db } from "@/servidor/firebase";
import { enviarCorreo, plantillas } from "@/servidor/correo";
import { ahora } from "@/servidor/utilidades";
import { esquemaRegistro } from "@/dominio/esquemas";
import { clavesBusqueda } from "@/dominio/busqueda";
import { limitar, ipDe } from "@/servidor/limites";

const RESPUESTA = {
  ok: true,
  mensaje: "Si los datos son correctos, te hemos enviado un correo para confirmar la cuenta.",
};

/**
 * Registro de paciente (Sprint 5). El paciente es el único perfil que se da de
 * alta solo; el rol lo pone el servidor, nunca el formulario.
 * La respuesta es la misma tanto si el correo ya existía como si no,
 * para no revelar qué correos tienen cuenta.
 */
export const POST = ruta(async (req) => {
  // Máximo 5 altas por hora desde la misma conexión.
  await limitar(`registro:ip:${ipDe(req)}`, { max: 5, ventanaMs: 60 * 60_000 });
  const d = await cuerpo(req, esquemaRegistro);
  // Y como mucho 3 intentos por hora con el mismo correo (evita llenar su bandeja).
  await limitar(`registro:email:${d.email.toLowerCase()}`, { max: 3, ventanaMs: 60 * 60_000 });

  const existente = await adminAuth.getUserByEmail(d.email).catch(() => null);
  if (existente) {
    await enviarCorreo({ para: d.email, ...plantillas.intentoRegistroDuplicado() });
    return RESPUESTA;
  }

  // ¿La clínica ya tenía una ficha con ese documento (alta presencial sin cuenta)?
  const fichas = await db.collection("pacientes").where("documento", "==", d.documento).limit(1).get();
  const ficha = fichas.docs[0];
  if (ficha && ficha.get("uid")) {
    // Ese documento ya tiene cuenta: avisamos a su titular, sin revelar nada aquí.
    const titular = await adminAuth.getUser(ficha.get("uid")).catch(() => null);
    if (titular?.email) await enviarCorreo({ para: titular.email, ...plantillas.intentoRegistroDuplicado() });
    return RESPUESTA;
  }

  const usuario = await adminAuth.createUser({
    email: d.email,
    password: d.contrasena,
    displayName: `${d.nombre} ${d.apellidos}`,
    emailVerified: false,
  });

  try {
    await adminAuth.setCustomUserClaims(usuario.uid, { rol: "paciente" });
    const refPaciente = ficha ? ficha.ref : db.collection("pacientes").doc();
    const lote = db.batch();
    lote.set(
      refPaciente,
      {
        uid: usuario.uid,
        nombre: d.nombre,
        apellidos: d.apellidos,
        documento: d.documento,
        busqueda: clavesBusqueda(d),
        fechaNacimiento: d.fechaNacimiento,
        email: d.email,
        telefono: d.telefono,
        direccion: ficha?.get("direccion") ?? "",
        contactoEmergencia: ficha?.get("contactoEmergencia") ?? null,
        estado: "activo",
        // La identidad la confirma la clínica en persona (Sprint 7).
        identidadVerificada: ficha?.get("identidadVerificada") ?? false,
        ...(ficha ? {} : { creadoEn: ahora() }),
      },
      { merge: true },
    );
    lote.set(db.collection("usuarios").doc(usuario.uid), {
      nombre: d.nombre,
      apellidos: d.apellidos,
      email: d.email,
      telefono: d.telefono,
      rol: "paciente",
      activo: true,
      pacienteId: refPaciente.id,
      creadoEn: ahora(),
      privacidadAceptadaEn: ahora(),
    });
    await lote.commit();

    const enlace = await adminAuth.generateEmailVerificationLink(d.email);
    await enviarCorreo({ para: d.email, ...plantillas.verificarCorreo(enlace) });
  } catch (error) {
    // Si algo falla a medias, no dejamos una cuenta sin ficha.
    await adminAuth.deleteUser(usuario.uid).catch(() => undefined);
    throw error;
  }

  return RESPUESTA;
});
