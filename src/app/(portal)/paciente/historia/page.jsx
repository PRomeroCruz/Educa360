"use client";

import { useState } from "react";
import { Download, FileHeart, FileText, Info } from "lucide-react";
import { miCuenta } from "@/lib/datos";
import { Aviso, Boton, BotonEnlace } from "@/components/ui/base";
import { useAccion, useDatos } from "@/lib/usar-datos";
import { EncabezadoPagina, useAvisar } from "@/components/ui/pagina";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";
import { Pestanas } from "@/components/ui/tabla";
import { TarjetaActo, TarjetaPrueba } from "@/components/historia";

/**
 * Historia para su propietario (Sprint 8): ordenada de lo más reciente a lo más
 * antiguo, separando consultas de resultados, en lenguaje claro.
 */
export default function MiHistoria() {
  const [pestana, setPestana] = useState("consultas");
  const d = useDatos("mi-historia", miCuenta.historia);
  const avisar = useAvisar();
  const descarga = useAccion(async () => {
    try {
      const datos = await miCuenta.exportar();
      const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `educa360-mis-datos-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      avisar("No se ha podido preparar la descarga. Inténtalo de nuevo.", "error");
    }
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Mi historia"
        subtitulo="Tus consultas firmadas y los resultados que tu profesional ha publicado."
        acciones={
          <>
            <Boton variante="secundario" icono={<Download className="size-4" />} cargando={descarga.enviando} onClick={() => void descarga.ejecutar()}>
              Descargar mis datos
            </Boton>
            <BotonEnlace href="/informe/historia" icono={<FileText className="size-4" />}>
              Informe en PDF
            </BotonEnlace>
          </>
        }
      />
      <div className="mb-4">
        <Aviso tono="info" icono={<Info className="size-4" />}>
          Aquí ves la información cuando tu profesional la cierra y publica. Si tienes dudas sobre algo, escríbele desde Mensajes o
          pregúntale en tu próxima cita.
        </Aviso>
      </div>
      <ConEstados
        cargando={d.cargando}
        error={d.error}
        datos={d.datos}
        reintentar={d.recargar}
        esqueleto={<Esqueleto className="h-64 rounded-2xl" />}
        vacio={{
          cuando: (x) => !x.actos.length && !x.solicitudes.length,
          titulo: "Aún no hay nada en tu historia",
          texto: "Cuando tengas consultas firmadas o resultados publicados, aparecerán aquí.",
        }}
      >
        {(x) => (
          <>
            <div className="mb-4">
              <Pestanas
                activa={pestana}
                cambiar={setPestana}
                pestanas={[
                  { valor: "consultas", texto: "Consultas", cuenta: x.actos.length },
                  { valor: "resultados", texto: "Resultados", cuenta: x.solicitudes.length },
                ]}
              />
            </div>
            <div className="space-y-4 animate-entrar">
              {pestana === "consultas" &&
                (x.actos.length ? (
                  x.actos.map((a) => <TarjetaActo key={a.id} acto={a} paraPaciente />)
                ) : (
                  <Vacio titulo="No hay consultas firmadas" icono={<FileHeart className="size-5" />} />
                ))}
              {pestana === "resultados" &&
                (x.solicitudes.length ? (
                  x.solicitudes.map((p) => <TarjetaPrueba key={p.id} prueba={p} paraPaciente />)
                ) : (
                  <Vacio titulo="No hay resultados publicados" />
                ))}
            </div>
          </>
        )}
      </ConEstados>
    </>
  );
}
