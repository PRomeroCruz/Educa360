import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { leerPaciente } from "@/servidor/clinico";
import { esquemaContactoPaciente } from "@/dominio/esquemas";

/** El paciente ve y mantiene sus propios datos de contacto (Sprint 7). */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente"] });
  return { paciente: await leerPaciente(exigirPaciente(s)) };
});

export const PATCH = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente"] });
  const id = exigirPaciente(s);
  const d = await cuerpo(req, esquemaContactoPaciente);
  const actual = await leerPaciente(id);
  const lote = db.batch();
  // Nombre, apellidos, documento y fecha de nacimiento los cambia la clínica, no el paciente.
  lote.update(db.collection("pacientes").doc(id), {
    telefono: d.telefono,
    direccion: d.direccion,
    contactoEmergencia: d.contactoEmergencia || null,
    actualizadoEn: Timestamp.now(),
  });
  lote.update(db.collection("usuarios").doc(s.uid), { telefono: d.telefono });
  await lote.commit();

  // Cambiar el correo de acceso exige volver a verificarlo.
  if (d.email !== actual.email) {
    await adminAuth.updateUser(s.uid, { email: d.email, emailVerified: false });
    await db.collection("pacientes").doc(id).update({ email: d.email });
    await db.collection("usuarios").doc(s.uid).update({ email: d.email });
    return { ok: true, verificarCorreo: true };
  }
  return { ok: true };
});
