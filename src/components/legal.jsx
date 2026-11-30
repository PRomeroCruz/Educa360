/** Maqueta común de las páginas legales: texto largo, cómodo de leer e imprimir. */
export function PaginaLegal({ titulo, actualizado, children }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
        Texto de ejemplo de un proyecto de prácticas: EDUCA360, S.L. y sus datos de contacto son ficticios. Antes de usar el portal
        con pacientes reales, este texto debe revisarlo un profesional del derecho.
      </p>
      <h1 className="text-3xl font-semibold tracking-tight">{titulo}</h1>
      <p className="mt-1 text-sm text-tenue">Última actualización: {actualizado}</p>
      <div className="legal mt-8 space-y-4 text-[15px] leading-relaxed text-suave [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-texto [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-marca-600 [&_a]:underline dark:[&_a]:text-marca-300">
        {children}
      </div>
    </article>
  );
}
