import { timingSafeEqual } from "node:crypto";
import { ruta, ErrorApi } from "@/servidor/errores";
import { usaEmuladores } from "@/servidor/firebase";
import { enviarRecordatorios } from "@/servidor/recordatorios";

/**
 * Tarea programada: recordatorio de las citas de mañana.
 * En Vercel la lanza el cron de `vercel.json` cada tarde, enviando la cabecera
 * `Authorization: Bearer <CRON_SECRET>`. Sin ese secreto no hace nada.
 * Con los emuladores se puede lanzar a mano desde /dev/correos.
 */
function autorizada(req) {
  if (usaEmuladores) return true;
  const secreto = process.env.CRON_SECRET;
  const recibido = req.headers.get("authorization") ?? "";
  if (!secreto) return false;
  const esperado = Buffer.from(`Bearer ${secreto}`);
  const llega = Buffer.from(recibido);
  return esperado.length === llega.length && timingSafeEqual(esperado, llega);
}

export const GET = ruta(async (req) => {
  if (!autorizada(req)) throw new ErrorApi("NO_AUTENTICADO", "No autorizado.");
  return enviarRecordatorios();
});
