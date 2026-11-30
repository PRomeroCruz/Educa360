"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Boton } from "@/components/ui/base";

/**
 * Muestra los códigos de respaldo recién creados, con botones para copiarlos y
 * descargarlos. Solo se ven una vez: el servidor guarda únicamente su hash.
 */
export function CodigosRespaldo({ codigos, email }) {
  const [copiado, setCopiado] = useState(false);
  const texto = [
    "Educa360 · Códigos de respaldo de la verificación en dos pasos",
    email ? `Cuenta: ${email}` : null,
    `Creados: ${new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}`,
    "",
    "Cada código sirve una sola vez. Guárdalos en un lugar seguro.",
    "",
    ...codigos,
  ]
    .filter((l) => l !== null)
    .join("\n");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      /* Sin permiso de portapapeles: el usuario puede descargarlos. */
    }
  }

  function descargar() {
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "educa360-codigos-respaldo.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-borde bg-superficie-2 p-3" aria-label="Códigos de respaldo">
        {codigos.map((c) => (
          <li key={c} className="select-all rounded-lg bg-superficie px-2 py-1.5 text-center font-mono text-sm tracking-wider tabular">
            {c}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <Boton
          variante="secundario"
          tamano="sm"
          className="flex-1"
          icono={copiado ? <Check className="size-4" /> : <Copy className="size-4" />}
          onClick={copiar}
        >
          {copiado ? "Copiados" : "Copiar"}
        </Boton>
        <Boton variante="secundario" tamano="sm" className="flex-1" icono={<Download className="size-4" />} onClick={descargar}>
          Descargar .txt
        </Boton>
      </div>
    </div>
  );
}
