import "server-only";
import { db } from "./firebase";
import { ErrorApi, noEncontrado } from "./errores";

/**
 * Comprueba en CADA petición que la asignación del alumno sigue vigente (Sprint 10):
 * no basta con comprobarlo al abrir la página. Si caduca con la pestaña abierta,
 * la siguiente petición se rechaza.
 */
export async function asignacionVigente(s, asignacionId) {
  const snap = await db.collection("asignaciones").doc(asignacionId).get();
  if (!snap.exists || snap.get("alumnoUid") !== s.uid) throw noEncontrado("Ese caso no está asignado a tu cuenta.");
  const hasta = snap.get("hasta");
  const desde = snap.get("desde");
  if (snap.get("revocada") === true) throw new ErrorApi("PROHIBIDO", "Tu tutor ha retirado el acceso a este caso.");
  if (hasta.toMillis() <= Date.now()) {
    throw new ErrorApi("PROHIBIDO", "El acceso a este caso terminó el día que fijó tu tutor. Si necesitas más tiempo, pídeselo.");
  }
  if (desde.toMillis() > Date.now()) throw new ErrorApi("PROHIBIDO", "Este caso aún no está disponible.");
  return snap;
}
