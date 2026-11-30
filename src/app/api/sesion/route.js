import { ruta } from "@/servidor/errores";
import { obtenerSesion } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { auditar } from "@/servidor/auditoria";
import { respaldoRestantes } from "@/servidor/respaldo";

/** Perfil de la sesión actual. No exige el segundo factor: lo informa. */
export const GET = ruta(async (req) => {
  const s = await obtenerSesion(req);
  const factor = s.segundoFactor.requerido ? await db.collection("segundo_factor").doc(s.uid).get() : null;
  return {
    uid: s.uid,
    email: s.email,
    nombre: s.nombre,
    rol: s.rol,
    pacienteId: s.pacienteId,
    esTutor: s.esTutor,
    emailVerificado: s.emailVerificado,
    segundoFactor: {
      ...s.segundoFactor,
      configurado: factor?.get("activo") === true,
      respaldoRestantes: factor ? respaldoRestantes(factor.get("respaldo")) : 0,
    },
  };
});

/** Deja constancia del inicio de sesión. */
export const POST = ruta(async (req) => {
  const s = await obtenerSesion(req);
  await auditar(s, { accion: "inicio_sesion", recurso: "sesion" });
  return { ok: true };
});
