"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { useSesion } from "@/lib/sesion";
import { miCuenta } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { Boton } from "@/components/ui/base";
import { Simbolo } from "@/components/layout/marca";
import { formatoFecha, formatoFechaHora } from "@/dominio/fechas";

/**
 * Informe de la historia clínica para imprimir o guardar en PDF (RGPD, derecho
 * de acceso). Se genera en el navegador del paciente con «Imprimir → Guardar
 * como PDF»: no hace falta ninguna librería ni guardar el PDF en el servidor.
 */
export default function InformeHistoria() {
  const router = useRouter();
  const { estado } = useSesion();
  const listo = estado.tipo === "autenticado" && estado.perfil.rol === "paciente";
  const d = useDatos(listo ? "exportacion" : null, miCuenta.exportar, { frescura: 0 });

  useEffect(() => {
    if (estado.tipo === "anonimo") router.replace("/acceso?volver=/informe/historia");
    else if (estado.tipo === "autenticado" && estado.perfil.rol !== "paciente") router.replace("/acceso-denegado");
  }, [estado, router]);

  if (!d.error && (!listo || d.cargando || !d.datos)) {
    return <p className="p-10 text-center text-sm text-tenue">Preparando tu informe…</p>;
  }
  if (d.error) {
    return (
      <div className="p-10 text-center text-sm">
        No se ha podido preparar el informe.{" "}
        <button className="font-medium text-marca-600 underline" onClick={d.recargar}>
          Reintentar
        </button>
      </div>
    );
  }

  const x = d.datos;
  const p = x.paciente;

  return (
    <div className="informe min-h-dvh bg-[#eef2f4] py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3 px-4 print:hidden">
        <Boton variante="secundario" icono={<ArrowLeft className="size-4" />} onClick={() => router.push("/paciente/historia")}>
          Volver
        </Boton>
        <Boton icono={<Printer className="size-4" />} onClick={() => window.print()}>
          Imprimir o guardar en PDF
        </Boton>
      </div>

      <article className="mx-auto max-w-[210mm] bg-white px-[16mm] py-[14mm] text-[13px] leading-relaxed text-[#1d2a2e] shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-[#0d807b] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-[#0d807b] print-color">
              <Simbolo className="size-7 text-white" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight text-[#0e2f33]">Informe de historia clínica</p>
              <p className="text-xs text-[#5b6b70]">Educa360 · Portal clínico</p>
            </div>
          </div>
          <p className="text-right text-xs text-[#5b6b70]">
            Generado el {formatoFechaHora(x.generadoEn)}
            <br />a petición del paciente
          </p>
        </header>

        <section className="mt-5 grid grid-cols-2 gap-x-8 gap-y-1.5 rounded-lg bg-[#f3f7f8] p-4 print-color">
          <Dato titulo="Paciente" valor={`${p.nombre} ${p.apellidos}`} />
          <Dato titulo="Documento" valor={p.documento} />
          <Dato titulo="Fecha de nacimiento" valor={p.fechaNacimiento ? formatoFecha(p.fechaNacimiento) : "—"} />
          <Dato titulo="Teléfono" valor={p.telefono || "—"} />
        </section>

        <Seccion titulo={`Consultas (${x.consultas.length})`}>
          {x.consultas.length === 0 && <Nada texto="No hay consultas firmadas." />}
          {x.consultas.map((c, i) => (
            <div key={i} className="break-inside-avoid border-b border-[#dfe7e9] py-3 last:border-0">
              <p className="font-semibold text-[#0e2f33]">
                {formatoFecha(c.fecha)} · <span className="font-normal text-[#5b6b70]">{c.profesional}</span>
              </p>
              <Campo titulo="Motivo" texto={c.motivo} />
              <Campo titulo="Exploración" texto={c.exploracion} />
              <Campo titulo="Valoración" texto={c.valoracion} />
              <Campo titulo="Plan" texto={c.plan} />
              {c.diagnosticos?.length > 0 && (
                <Campo titulo="Diagnósticos" texto={c.diagnosticos.map((g) => (g.codigo ? `${g.codigo} ${g.descripcion}` : g.descripcion)).join(" · ")} />
              )}
              {c.adendas.map((a, j) => (
                <p key={j} className="mt-1.5 border-l-2 border-[#9b8ae0] pl-2 text-[12px]">
                  <span className="font-semibold">Corrección ({formatoFecha(a.fecha)}, {a.autor}):</span> {a.texto}
                </p>
              ))}
            </div>
          ))}
        </Seccion>

        <Seccion titulo={`Resultados de pruebas (${x.resultados.length})`}>
          {x.resultados.length === 0 && <Nada texto="No hay resultados publicados." />}
          {x.resultados.map((r, i) => (
            <div key={i} className="break-inside-avoid border-b border-[#dfe7e9] py-3 last:border-0">
              <p className="font-semibold text-[#0e2f33]">
                {r.tipo} · <span className="font-normal text-[#5b6b70]">{formatoFecha(r.publicadoEn)} · {r.profesional}</span>
              </p>
              <Campo titulo="Resultado" texto={r.resultado} />
              <Campo titulo="Informe" texto={r.informe} />
            </div>
          ))}
        </Seccion>

        <footer className="mt-8 border-t border-[#dfe7e9] pt-3 text-[11px] leading-snug text-[#5b6b70]">
          Documento generado por el propio paciente desde Educa360. Contiene datos de salud, que son información
          especialmente protegida: guárdalo en un lugar seguro y compártelo solo con quien tú decidas. Solo incluye las
          consultas firmadas y los resultados publicados por tus profesionales.
        </footer>
      </article>

      <style>{`
        @page { size: A4; margin: 14mm 16mm; }
        @media print {
          html, body { background: #fff !important; }
          .print-color { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
}

function Dato({ titulo, valor }) {
  return (
    <p>
      <span className="text-[11px] uppercase tracking-wide text-[#5b6b70]">{titulo}</span>
      <br />
      <span className="font-medium">{valor}</span>
    </p>
  );
}

function Seccion({ titulo, children }) {
  return (
    <section className="mt-6">
      <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0d807b]">{titulo}</h2>
      {children}
    </section>
  );
}

function Campo({ titulo, texto }) {
  if (!texto) return null;
  return (
    <p className="mt-1 whitespace-pre-wrap">
      <span className="font-semibold">{titulo}: </span>
      {texto}
    </p>
  );
}

function Nada({ texto }) {
  return <p className="py-2 text-[#5b6b70]">{texto}</p>;
}
