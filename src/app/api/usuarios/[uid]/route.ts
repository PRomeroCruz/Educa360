import { Timestamp } from "firebase-admin/firestore";
import { ruta, cuerpo, ErrorApi, noEncontrado } from "@/servidor/errores";
import { exigir } from "@/servidor/sesion";
import { adminAuth, db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";
import { esquemaCambioUsuario } from "@/dominio/esquemas";
import { NOMBRE_ROL, type Rol } from "@/dominio/roles";

/**
 * Cambio de rol o activación (Sprint 9).
 * - Desactivar en lugar de borrar: borrar rompería la trazabilidad de la auditoría.
 * - Al cambiar el rol o desactivar se revocan las sesiones abiertas, porque un rol
 *   recién asignado no se aplica hasta que la sesión se renueva (Sprint 5).
 * - Cada cambio queda registrado: quién, a quién, cuándo y qué.
 */
export const PATCH = ruta(async (req, { params }: { params: Promise<{ uid: string }> }) => {
  const s = await exigir(req, { roles: ["administracion"] });
  const { uid } = await params;
  if (uid === s.uid) throw new ErrorApi("PROHIBIDO", "No puedes cambiar tu propio rol ni desactivar tu propia cuenta.");
  const d = await cuerpo(req, esquemaCambioUsuario);

  const ref = db.collection("usuarios").doc(uid);
  const snap = await ref.get();
  if (!snap.exists) throw noEncontrado("Esa cuenta no existe.");
  const rolActual = snap.get("rol") as Rol;

  if (d.rol && d.rol !== rolActual) {
    if (["paciente", "profesional"].includes(d.rol) || ["paciente", "profesional"].includes(rolActual)) {
      throw new ErrorApi(
        "DATOS_NO_VALIDOS",
        "Las cuentas de paciente y profesional van ligadas a su ficha: no se pueden convertir en otro perfil. Crea una cuenta nueva.",
      );
    }
    await ref.update({ rol: d.rol, actualizadoEn: Timestamp.now() });
    await adminAuth.setCustomUserClaims(uid, { rol: d.rol });
    await adminAuth.revokeRefreshTokens(uid);
    await auditar(s, {
      accion: "rol_cambiado",
      recurso: "usuario",
      recursoId: uid,
      motivo: `${NOMBRE_ROL[rolActual]} → ${NOMBRE_ROL[d.rol]}`,
    });
  }

  if (d.activo !== undefined && d.activo !== (snap.get("activo") !== false)) {
    await ref.update({ activo: d.activo, actualizadoEn: Timestamp.now() });
    await adminAuth.updateUser(uid, { disabled: !d.activo });
    if (!d.activo) await adminAuth.revokeRefreshTokens(uid);
    await auditar(s, { accion: d.activo ? "usuario_activado" : "usuario_desactivado", recurso: "usuario", recursoId: uid });
  }
  return { ok: true };
});
