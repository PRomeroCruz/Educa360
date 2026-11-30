import Link from "next/link";
import { Logo } from "@/components/layout/marca";

export default function LayoutPublico({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-borde bg-fondo/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav aria-label="Principal" className="flex items-center gap-1 text-sm">
            <Link href="/profesionales" className="hidden rounded-lg px-3 py-2 font-medium text-suave hover:text-texto sm:block">
              Cuadro médico
            </Link>
            <Link href="/acceso" className="rounded-lg px-3 py-2 font-medium text-suave hover:text-texto">
              Entrar
            </Link>
            <Link
              href="/registro"
              className="rounded-xl bg-gradient-to-b from-marca-500 to-marca-600 px-4 py-2 font-semibold text-white shadow-sm hover:from-marca-600 hover:to-marca-700"
            >
              Crear cuenta
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-borde">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-xs text-tenue sm:flex-row sm:justify-between sm:px-6">
          <p>© Educa360 · Proyecto de prácticas. Todos los datos son ficticios.</p>
          <p>Si es una urgencia, llama al 112.</p>
        </div>
      </footer>
    </div>
  );
}
