"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, CloudUpload, FileSignature, Plus, Trash2, TriangleAlert } from "lucide-react";
import { actos as apiActos } from "@/lib/datos";
import { ErrorCliente } from "@/lib/api";
import { AreaTexto, Aviso, Boton, Campo, Insignia } from "@/components/ui/base";
import { Confirmar } from "@/components/ui/dialogo";
import { formatoHora } from "@/dominio/fechas";

/**
 * Acto clínico en borrador (Sprint 8). Se guarda solo al dejar de escribir:
 * perder media consulta es inaceptable. El paciente no ve el borrador.
 */
export function EditorActo({ acto, alFirmar }) {
  const [f, setF] = useState({ motivo: acto.motivo, exploracion: acto.exploracion, valoracion: acto.valoracion, plan: acto.plan });
  const [diagnosticos, setDiagnosticos] = useState(acto.diagnosticos);
  const [estado, setEstado] = useState({ tipo: "guardado", en: acto.actualizadoEn });
  const [confirmar, setConfirmar] = useState(false);
  const [firmando, setFirmando] = useState(false);
  const [errorFirma, setErrorFirma] = useState("");
  const primera = useRef(true);
  const ultimo = useRef(JSON.stringify({ ...f, diagnosticos }));

  async function guardar() {
    const datos = { ...f, diagnosticos: diagnosticos.filter((d) => d.descripcion.trim().length >= 2) };
    const huella = JSON.stringify({ ...f, diagnosticos });
    if (huella === ultimo.current && estado.tipo === "guardado") return true;
    setEstado({ tipo: "guardando" });
    try {
      const r = await apiActos.guardar(acto.id, datos);
      ultimo.current = huella;
      setEstado({ tipo: "guardado", en: r.actualizadoEn });
      return true;
    } catch (e) {
      setEstado({ tipo: "error", mensaje: e instanceof ErrorCliente ? e.message : "No se ha podido guardar." });
      return false;
    }
  }

  useEffect(() => {
    if (primera.current) {
      primera.current = false;
      return;
    }
    setEstado((e) => (e.tipo === "guardando" ? e : { tipo: "pendiente" }));
    const t = setTimeout(() => void guardar(), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, diagnosticos]);

  // Aviso al cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    const aviso = (e) => {
      if (estado.tipo === "pendiente" || estado.tipo === "guardando" || estado.tipo === "error") e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [estado.tipo]);

  async function firmar() {
    setFirmando(true);
    setErrorFirma("");
    try {
      if (!(await guardar())) throw new Error("Primero hay que guardar el borrador.");
      await apiActos.firmar(acto.id);
      setConfirmar(false);
      alFirmar();
    } catch (e) {
      setErrorFirma(e instanceof Error ? e.message : "No se ha podido firmar.");
    } finally {
      setFirmando(false);
    }
  }

  const cambiar = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <section aria-label="Acto clínico en borrador" className="rounded-2xl border border-amber-300 bg-superficie p-5 dark:border-amber-800">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Consulta en curso</h3>
          <Insignia tono="aviso">Borrador · el paciente no lo ve</Insignia>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-tenue" role="status" aria-live="polite">
          {estado.tipo === "guardado" && (
            <>
              <CircleCheck className="size-3.5 text-emerald-600" aria-hidden /> Guardado a las {formatoHora(estado.en)}
            </>
          )}
          {estado.tipo === "guardando" && (
            <>
              <CloudUpload className="size-3.5 animate-pulse" aria-hidden /> Guardando…
            </>
          )}
          {estado.tipo === "pendiente" && "Cambios sin guardar…"}
          {estado.tipo === "error" && (
            <span className="flex items-center gap-1.5 text-rose-600">
              <TriangleAlert className="size-3.5" aria-hidden /> {estado.mensaje}{" "}
              <button className="font-semibold underline" onClick={() => void guardar()}>
                Reintentar
              </button>
            </span>
          )}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <AreaTexto etiqueta="Motivo de consulta" rows={3} value={f.motivo} onChange={cambiar("motivo")} required />
        <AreaTexto etiqueta="Exploración" rows={3} value={f.exploracion} onChange={cambiar("exploracion")} />
        <AreaTexto etiqueta="Valoración" rows={3} value={f.valoracion} onChange={cambiar("valoracion")} required />
        <AreaTexto etiqueta="Plan" rows={3} value={f.plan} onChange={cambiar("plan")} />
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-[13px] font-medium">Diagnósticos</legend>
        <div className="space-y-2">
          {diagnosticos.map((d, i) => (
            <div key={i} className="flex items-end gap-2">
              <Campo
                etiqueta={i === 0 ? "Código (opcional)" : undefined}
                aria-label="Código del diagnóstico"
                contenedor="w-32"
                value={d.codigo ?? ""}
                onChange={(e) => setDiagnosticos((l) => l.map((x, j) => (j === i ? { ...x, codigo: e.target.value } : x)))}
                placeholder="CIE-10"
              />
              <Campo
                etiqueta={i === 0 ? "Descripción" : undefined}
                aria-label="Descripción del diagnóstico"
                contenedor="flex-1"
                value={d.descripcion}
                onChange={(e) => setDiagnosticos((l) => l.map((x, j) => (j === i ? { ...x, descripcion: e.target.value } : x)))}
              />
              <Boton
                variante="fantasma"
                aria-label="Quitar diagnóstico"
                onClick={() => setDiagnosticos((l) => l.filter((_, j) => j !== i))}
              >
                <Trash2 className="size-4" />
              </Boton>
            </div>
          ))}
        </div>
        <Boton
          variante="suave"
          tamano="sm"
          className="mt-2"
          icono={<Plus className="size-3.5" />}
          onClick={() => setDiagnosticos((l) => [...l, { codigo: "", descripcion: "" }])}
        >
          Añadir diagnóstico
        </Boton>
      </fieldset>

      <div className="mt-5 flex justify-end border-t border-borde pt-4">
        <Boton icono={<FileSignature className="size-4" />} onClick={() => setConfirmar(true)}>
          Firmar acto
        </Boton>
      </div>

      <Confirmar
        abierto={confirmar}
        cerrar={() => setConfirmar(false)}
        titulo="Firmar el acto clínico"
        texto="Una vez firmado, el acto no se podrá modificar. Si después hay que corregir algo, se hará con una adenda que quedará junto al original. El paciente lo verá en su historia."
        textoBoton="Firmar"
        cargando={firmando}
        alConfirmar={() => void firmar()}
      >
        {errorFirma && (
          <div className="mt-3">
            <Aviso tono="peligro">{errorFirma}</Aviso>
          </div>
        )}
      </Confirmar>
    </section>
  );
}
