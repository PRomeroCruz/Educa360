import { ruta } from "@/servidor/errores";
import { db } from "@/servidor/firebase";
import { serializar } from "@/servidor/utilidades";

/** Contenidos publicados del portal público. No requiere sesión. */
export const GET = ruta(async () => {
  const snap = await db.collection("contenidos_publicados").get();
  return {
    contenidos: snap.docs.map((d) => serializar<{ slug: string; tipo: string; titulo: string; resumen: string; cuerpo: string; imagenUrl: string | null; imagenAlt: string | null; publicadoEn: string }>(d.data())),
  };
});
