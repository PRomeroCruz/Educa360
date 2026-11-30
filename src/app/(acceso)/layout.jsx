import { CalendarCheck, FileLock2, MessageSquareHeart } from "lucide-react";
import { Logo } from "@/components/layout/marca";

export default function LayoutAcceso({ children }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-[#071a1d] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-marca-500/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-[28rem] rounded-full bg-cyan-500/10 blur-3xl" aria-hidden />
        <Logo claro />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">Tu salud, organizada y en buenas manos.</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Pide cita, consulta tus resultados cuando tu profesional los publique y habla con quien te atiende, desde cualquier dispositivo.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            {[
              { i: CalendarCheck, t: "Citas en segundos, sin llamadas ni esperas." },
              { i: FileLock2, t: "Tu historia solo la ven quienes te atienden. Y tú ves quién ha entrado." },
              { i: MessageSquareHeart, t: "Mensajes con tu profesional, sin salir del portal." },
            ].map(({ i: Icono, t }) => (
              <li key={t} className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-marca-300">
                  <Icono className="size-4" aria-hidden />
                </span>
                <span className="pt-1.5">{t}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-slate-400">Entorno de prácticas · Todos los datos son ficticios.</p>
      </aside>
      <main id="contenido" className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px] animate-entrar">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
