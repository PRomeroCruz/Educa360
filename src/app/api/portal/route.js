import { ruta } from "@/servidor/errores";
import { db } from "@/servidor/firebase";
import { serializar } from "@/servidor/utilidades";

/** Contenidos publicados del portal público. No requiere sesión. */
export const GET = ruta(async () => {
  const snap = await db.collection("contenidos_publicados").get();
  return {
    contenidos: snap.docs.map((d) => serializar(d.data())),
  };
});
