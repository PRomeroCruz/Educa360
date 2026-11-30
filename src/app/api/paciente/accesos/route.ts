import { ruta } from "@/servidor/errores";
import { exigir, exigirPaciente } from "@/servidor/sesion";
import { db } from "@/servidor/firebase";
import { doc } from "@/servidor/utilidades";
import type { RegistroAuditoria } from "@/dominio/tipos";

const TEXTO: Record<string, string> = {
  lectura_expediente: "Consultó tu historia clínica",
  acceso_excepcional: "Accedió de forma excepcional a tu historia",
  acceso_denegado: "Intentó acceder a tu historia y el sistema lo impidió",
  acto_creado: "Empezó a redactar una consulta",
  acto_firmado: "Firmó una consulta",
  adenda_creada: "Añadió una corrección a una consulta",
  solicitud_creada: "Solicitó una prueba",
  resultado_publicado: "Publicó un resultado para ti",
  cita_creada: "Reservó una cita",
  cita_modificada: "Modificó una cita",
  lectura_caso_formativo: "Un alumno en prácticas consultó tu caso, sin datos identificativos",
  lectura_historia_propia: "Consultaste tu historia",
};

/**
 * Vista del paciente sobre quién ha accedido a su información (Sprint 6),
 * en lenguaje comprensible y sin identificadores técnicos.
 */
export const GET = ruta(async (req) => {
  const s = await exigir(req, { roles: ["paciente"] });
  const pacienteId = exigirPaciente(s);
  const snap = await db.collection("auditoria").where("pacienteId", "==", pacienteId).orderBy("fecha", "desc").limit(200).get();
  return {
    accesos: snap.docs
      .map((d) => doc<RegistroAuditoria>(d))
      .filter((r) => TEXTO[r.accion])
      .map((r) => ({
        id: r.id,
        fecha: r.fecha,
        quien: r.actorUid === s.uid ? "Tú" : r.actorRol === "alumno" ? "Alumno en prácticas (anónimo)" : r.actorNombre,
        perfil: r.actorRol,
        que: TEXTO[r.accion],
        excepcional: r.excepcional,
        motivo: r.excepcional ? r.motivo : null,
        denegado: r.resultado === "denegado",
      })),
  };
});
