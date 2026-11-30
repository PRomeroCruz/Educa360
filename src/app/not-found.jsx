import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main id="contenido" className="flex min-h-dvh items-center justify-center px-5">
      <div className="max-w-sm text-center">
        <p className="text-5xl font-semibold tracking-tight text-marca-500 tabular">404</p>
        <h1 className="mt-3 text-xl font-semibold">Esta página no existe</h1>
        <p className="mt-2 text-sm text-tenue">Puede que el enlace esté mal escrito o que la página ya no esté disponible.</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-xl bg-gradient-to-b from-marca-500 to-marca-600 px-4 text-sm font-semibold text-white"
        >
          Ir a la portada
        </Link>
      </div>
    </main>
  );
}
