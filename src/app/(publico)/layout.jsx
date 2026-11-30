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
      <footer className="border-t border-borde bg-superficie">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-tenue">
              Portal clínico de EDUCA360, S.L.: citas, historia clínica y mensajes con tu profesional, con tus datos protegidos.
            </p>
          </div>
          <nav aria-label="Portal">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tenue">Portal</p>
            <ul className="space-y-1.5">
              <li><Link href="/profesionales" className="text-suave hover:text-texto">Cuadro médico</Link></li>
              <li><Link href="/acceso" className="text-suave hover:text-texto">Entrar</Link></li>
              <li><Link href="/registro" className="text-suave hover:text-texto">Crear cuenta</Link></li>
            </ul>
          </nav>
          <nav aria-label="Legal">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tenue">Legal</p>
            <ul className="space-y-1.5">
              <li><Link href="/privacidad" className="text-suave hover:text-texto">Política de privacidad</Link></li>
              <li><Link href="/aviso-legal" className="text-suave hover:text-texto">Aviso legal</Link></li>
              <li><Link href="/privacidad#cookies" className="text-suave hover:text-texto">Cookies</Link></li>
            </ul>
          </nav>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-tenue">Urgencias</p>
            <p className="text-suave">
              Si es una urgencia, llama al <a href="tel:112" className="font-semibold text-rose-600 dark:text-rose-400">112</a>.
              Este portal no atiende urgencias.
            </p>
          </div>
        </div>
        <div className="border-t border-borde">
          <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-tenue sm:px-6">
            © {new Date().getFullYear()} EDUCA360, S.L. · Proyecto de prácticas. Todos los datos son ficticios.
          </p>
        </div>
      </footer>
    </div>
  );
}
