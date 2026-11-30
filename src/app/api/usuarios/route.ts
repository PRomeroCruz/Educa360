import { ruta, cuerpo, conflicto, ErrorApi } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";
import { ahora, doc } from "@/servidor/utilidades";
import { esquemaUsuarioNuevo } from "@/dominio/esquemas";
import type { Usuario } from "@/dominio/tipos";

/**
 * Gestión de cuentas (Sprint 9). Según la matriz de permisos aprobada, las cuentas
 * las gestiona ADMINISTRACIÓN; el administrador del sistema solo lee la auditoría.
 */
export const GET = ruta(async (req) => {
  await exigir(req, { roles: ["administracion"] });
  const snap = await db.collection("usuarios").limit(2000).get();
  const usuarios = snap.docs
    .map((d) => {
      const u = doc<Usuario & { id: string }>(d);
      return { ...u, uid: d.id };
    })
    .sort((a, b) => `${a.apellidos} ${a.nombre}`.localeCompare(`${b.apellidos} ${b.nombre}`));
  return { usuarios };
});

/**
 * Alta de cuenta interna (administración, editor, alumno, administrador del sistema).
 * Los profesionales se dan de alta desde «Profesionales» (necesitan ficha) y los
 * pacientes se registran ellos mismos o desde «Pacientes».
 */
export const POST = ruta(async (req) => {
  const s = await exigir(req, { roles: ["administracion"] });
  const d = await cuerpo(req, esquemaUsuarioNuevo);
  if (d.rol === "profesional" || d.rol === "paciente") {
    throw new ErrorApi(
      "DATOS_NO_VALIDOS",
      d.rol === "profesional" ? "Los profesionales se dan de alta desde «Profesionales», con su ficha." : "Los pacientes se dan de alta desde «Pacientes».",
    );
  }
  if (await adminAuth.getUserByEmail(d.email).catch(() => null)) throw conflicto("Ya existe una cuenta con ese correo.");

  const u = await adminAuth.createUser({
    email: d.email,
    password: d.contrasenaTemporal,
    displayName: `${d.nombre} ${d.apellidos}`,
    emailVerified: true,
  });
  await adminAuth.setCustomUserClaims(u.uid, { rol: d.rol });
  await db.collection("usuarios").doc(u.uid).set({
    nombre: d.nombre,
    apellidos: d.apellidos,
    email: d.email,
    telefono: d.telefono || null,
    rol: d.rol,
    activo: true,
    pacienteId: null,
    creadoEn: ahora(),
    creadoPor: s.uid,
  });
  await auditar(s, { accion: "usuario_creado", recurso: "usuario", recursoId: u.uid, motivo: `Rol: ${d.rol}` });
  return { uid: u.uid };
});
