"use client";

import Link from "next/link";
import { ArrowRight, Building2, CalendarCheck, Clock, FileLock2, Info, MessagesSquare, Phone, Stethoscope, UserPlus } from "lucide-react";
import { catalogo, contenidos } from "@/lib/datos";
import { useDatos } from "@/lib/usar-datos";
import { BotonEnlace, Tarjeta } from "@/components/ui/base";
import { Esqueleto } from "@/components/ui/estados";

/** Portada pública: servicios, sedes y contenidos publicados por el editor. */
export default function Portada() {
  const cat = useDatos("catalogo", catalogo.publico, { frescura: 300_000 });
  const cont = useDatos("portal", contenidos.portal);
  const destacados = (cont.datos?.contenidos ?? []).filter((c) => c.tipo === "portada");
  const servicios = (cont.datos?.contenidos ?? []).filter((c) => c.tipo === "servicio");
  const paginas = (cont.datos?.contenidos ?? []).filter((c) => c.tipo === "pagina");

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-marca-300/20 blur-3xl" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="animate-entrar">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-borde bg-superficie px-3 py-1 text-xs font-medium text-suave">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden /> Citas disponibles esta semana
            </p>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Tu clínica, <span className="text-marca-600 dark:text-marca-300">a un clic</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-suave">
              Pide cita con tu profesional, consulta tus resultados cuando estén listos y resuelve dudas por mensaje. Con tus datos
              protegidos y siempre sabiendo quién los ha visto.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <BotonEnlace href="/registro" tamano="lg" icono={<CalendarCheck className="size-4" />}>
                Pedir cita
              </BotonEnlace>
              <BotonEnlace href="/profesionales" tamano="lg" variante="secundario" icono={<Stethoscope className="size-4" />}>
                Ver cuadro médico
              </BotonEnlace>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { i: CalendarCheck, t: "Citas online", d: "Elige profesional, día y hora en segundos." },
              { i: FileLock2, t: "Historia protegida", d: "Solo la ven quienes te atienden. Tú ves cada acceso." },
              { i: MessagesSquare, t: "Mensajes", d: "Habla con tu profesional sin llamar." },
              { i: Clock, t: "Sin esperas", d: "Recordatorios y cambios de cita por correo." },
            ].map(({ i: Icono, t, d }) => (
              <div key={t} className="rounded-2xl border border-borde bg-superficie p-5">
                <span className="mb-3 flex size-9 items-center justify-center rounded-xl bg-marca-50 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
                  <Icono className="size-4" aria-hidden />
                </span>
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm text-tenue">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {destacados.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <div className={destacados.length > 1 ? "grid gap-4 md:grid-cols-2" : "grid gap-4"}>
            {destacados.map((c) => (
              <Link
                key={c.slug}
                href={`/informacion/${c.slug}`}
                className="group overflow-hidden rounded-2xl border border-borde bg-superficie"
              >
                {c.imagenUrl && <img src={c.imagenUrl} alt={c.imagenAlt ?? ""} className="h-44 w-full object-cover" />}
                <div className="p-5">
                  <p className="text-lg font-semibold group-hover:text-marca-600">{c.titulo}</p>
                  <p className="mt-1 text-sm text-tenue">{c.resumen}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="border-y border-borde bg-superficie">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Especialidades</h2>
          <p className="mt-1 text-sm text-tenue">Todo lo que puedes reservar desde el portal.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cat.cargando && !cat.datos
              ? [0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24 rounded-2xl" />)
              : cat.datos?.especialidades.map((e) => (
                  <Link
                    key={e.id}
                    href={`/profesionales?especialidad=${e.id}`}
                    className="group rounded-2xl border border-borde p-4 hover:border-marca-300 hover:bg-marca-50/40 dark:hover:bg-marca-900/20"
                  >
                    <p className="flex items-center justify-between font-semibold">
                      {e.nombre}
                      <ArrowRight className="size-4 text-tenue transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-tenue">{e.descripcion}</p>
                  </Link>
                ))}
          </div>
          {cat.error && <p className="mt-4 text-sm text-tenue">No se ha podido cargar el catálogo ahora mismo.</p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Cómo funciona</h2>
        <p className="mt-1 text-sm text-tenue">En tres pasos, sin llamadas ni esperas.</p>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { i: UserPlus, t: "Crea tu cuenta", d: "Con tu correo y tu documento. La clínica comprueba tu identidad en tu primera visita." },
            { i: CalendarCheck, t: "Elige hueco", d: "Especialidad, profesional, sede y hora. Te llega la confirmación y un recordatorio el día antes." },
            { i: FileLock2, t: "Consulta tu historia", d: "Tus informes y resultados, cuando tu profesional los publique. Y quién ha visto tus datos." },
          ].map(({ i: Icono, t, d }, n) => (
            <li key={t} className="relative rounded-2xl border border-borde bg-superficie p-5">
              <span className="absolute right-5 top-4 text-3xl font-semibold text-borde tabular" aria-hidden>
                {n + 1}
              </span>
              <span className="mb-3 flex size-9 items-center justify-center rounded-xl bg-marca-50 text-marca-600 dark:bg-marca-900/40 dark:text-marca-300">
                <Icono className="size-4" aria-hidden />
              </span>
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-tenue">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {servicios.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Servicios destacados</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {servicios.map((c) => (
              <Link key={c.slug} href={`/informacion/${c.slug}`}>
                <Tarjeta className="h-full hover:border-marca-300">
                  <p className="font-semibold">{c.titulo}</p>
                  <p className="mt-1 text-sm text-tenue">{c.resumen}</p>
                </Tarjeta>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">Nuestras sedes</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {cat.datos?.sedes.map((s) => (
            <div key={s.id} className="rounded-2xl border border-borde bg-superficie p-5">
              <Building2 className="mb-3 size-5 text-marca-600 dark:text-marca-300" aria-hidden />
              <p className="font-semibold">{s.nombre}</p>
              <p className="mt-1 text-sm text-tenue">{s.direccion}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-suave">
                <Clock className="size-3.5" aria-hidden /> {s.horario}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-suave tabular">
                <Phone className="size-3.5" aria-hidden /> {s.telefono}
              </p>
            </div>
          ))}
        </div>
        {paginas.length > 0 && (
          <div className="mt-10 rounded-2xl border border-borde bg-superficie p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Info className="size-4 text-marca-600 dark:text-marca-300" aria-hidden /> Información útil
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {paginas.map((p) => (
                <li key={p.slug}>
                  <Link href={`/informacion/${p.slug}`} className="font-medium text-marca-600 hover:underline dark:text-marca-300">
                    {p.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
