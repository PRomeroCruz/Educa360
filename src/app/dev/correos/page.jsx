"use client";

import { useEffect, useState } from "react";
import { BellRing, KeyRound, Mail, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useDatos } from "@/lib/usar-datos";
import { Boton, Tarjeta } from "@/components/ui/base";
import { ConEstados } from "@/components/ui/estados";
import { formatoFechaHora } from "@/dominio/fechas";

/** Herramienta de desarrollo: solo funciona con los emuladores (la API responde 404 fuera). */
export default function BandejaDesarrollo() {
  const [vuelta, setVuelta] = useState(0);
  const d = useDatos(`dev-${vuelta}`, () => api("/api/dev"));
  const [recordando, setRecordando] = useState(false);
  const [resultado, setResultado] = useState("");

  async function recordar() {
    setRecordando(true);
    try {
      const r = await api("/api/tareas/recordatorios");
      setResultado(`Citas de mañana (${r.dia}): ${r.citas}. Recordatorios enviados ahora: ${r.enviados}.`);
      setVuelta((v) => v + 1);
    } catch {
      setResultado("No se han podido enviar los recordatorios.");
    } finally {
      setRecordando(false);
    }
  }
  useEffect(() => {
    const t = setInterval(() => setVuelta((v) => v + 1), 10_000);
    return () => clearInterval(t);
  }, []);

  const enlazar = (texto) =>
    texto.split(/(https?:\/\/\S+)/g).map((p, i) =>
      /^https?:\/\//.test(p) ? (
        <a key={i} href={p} target="_blank" rel="noreferrer" className="break-all font-semibold text-marca-600 underline">
          {p}
        </a>
      ) : (
        <span key={i}>{p}</span>
      ),
    );

  return (
    <main id="contenido" className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Solo desarrollo</p>
          <h1 className="text-2xl font-semibold tracking-tight">Bandeja de correos y códigos</h1>
          <p className="text-sm text-tenue">Se actualiza cada 10 segundos. Fuera de los emuladores esta página no funciona.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" icono={<BellRing className="size-4" />} cargando={recordando} onClick={recordar}>
            Enviar recordatorios de mañana
          </Boton>
          <Boton variante="secundario" icono={<RefreshCw className="size-4" />} onClick={() => setVuelta((v) => v + 1)}>
            Actualizar
          </Boton>
        </div>
      </div>
      {resultado && <p className="mb-4 rounded-xl bg-superficie-2 px-4 py-2.5 text-sm">{resultado}</p>}
      <ConEstados cargando={d.cargando} error={d.error} datos={d.datos} reintentar={d.recargar}>
        {(x) => (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <Tarjeta titulo="Correos enviados" descripcion="Texto literal de cada aviso: compruebe que no lleva datos clínicos." sinRelleno>
              <ul className="divide-y divide-borde">
                {x.correos.length === 0 && (
                  <li className="px-5 py-10 text-center text-sm text-tenue">Aún no se ha enviado ningún correo.</li>
                )}
                {x.correos.map((c) => (
                  <li key={c.id} className="px-5 py-4">
                    <div className="flex items-center gap-2 text-xs text-tenue">
                      <Mail className="size-3.5" aria-hidden /> {c.para} · {formatoFechaHora(c.enviadoEn)}
                    </div>
                    <p className="mt-1 text-sm font-semibold">{c.asunto}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-suave">{enlazar(c.texto)}</p>
                  </li>
                ))}
              </ul>
            </Tarjeta>
            <Tarjeta titulo="Códigos de segundo factor" descripcion="Código actual de cada cuenta con la verificación configurada.">
              <ul className="space-y-2">
                {x.codigos.length === 0 && <li className="text-sm text-tenue">Ninguna cuenta tiene códigos configurados.</li>}
                {x.codigos.map((c) => (
                  <li key={c.email} className="flex items-center justify-between gap-2 rounded-xl bg-superficie-2 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2 text-xs text-suave">
                      <KeyRound className="size-3.5 shrink-0" aria-hidden />
                      <span className="truncate">{c.email}</span>
                    </span>
                    <span className="font-mono text-base font-semibold tracking-wider tabular">{c.codigo}</span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          </div>
        )}
      </ConEstados>
    </main>
  );
}
