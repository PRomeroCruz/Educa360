"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleCheck, Stethoscope } from "lucide-react";
import { catalogo as apiCatalogo, citas as apiCitas, pacientes as apiPacientes } from "@/lib/datos";
import { useAccion, useDatos, useRetardado } from "@/lib/usar-datos";
import { Aviso, Avatar, Boton, AreaTexto, Selector, Tarjeta, cx } from "@/components/ui/base";
import { ConEstados, Esqueleto, Vacio } from "@/components/ui/estados";
import { Buscador } from "@/components/ui/tabla";
import { SelectorHuecos } from "@/components/selector-huecos";
import { formatoFechaLarga, formatoHora } from "@/dominio/fechas";

/** Un paso numerado de la reserva. Fuera del componente para no remontar su contenido. */
function Paso({ n, titulo, listo, children }) {
  return (
    <Tarjeta>
      <div className="mb-4 flex items-center gap-3">
        <span
          className={cx(
            "flex size-7 items-center justify-center rounded-full text-xs font-semibold",
            listo ? "bg-marca-500 text-white" : "bg-superficie-2 text-suave",
          )}
        >
          {listo ? <Check className="size-4" aria-hidden /> : n}
        </span>
        <h2 className="text-[15px] font-semibold">{titulo}</h2>
      </div>
      {children}
    </Tarjeta>
  );
}

/**
 * Reserva paso a paso (Sprint 7): especialidad → servicio y profesional → hueco → confirmar.
 * La usa el paciente para sí mismo y administración para cualquier paciente.
 */
export function Reserva({ paraAdministracion, volver, fechaInicial, profesionalInicial }) {
  const router = useRouter();
  const cat = useDatos("catalogo", apiCatalogo.publico, { frescura: 300_000 });
  const [pacienteId, setPacienteId] = useState("");
  const [busca, setBusca] = useState("");
  const q = useRetardado(busca.trim());
  const pacs = useDatos(paraAdministracion ? `pacientes-${q}` : null, () => apiPacientes.buscar(q));
  const [elegido, setElegido] = useState(null);
  const [especialidadId, setEspecialidadId] = useState("");
  const [servicioId, setServicioId] = useState("");
  const [profesionalId, setProfesionalId] = useState("");
  const [sedeId, setSedeId] = useState("");
  const [hueco, setHueco] = useState(null);
  const [motivo, setMotivo] = useState("");
  const [hecho, setHecho] = useState(null);

  // Venir desde el calendario: profesional y día ya elegidos.
  useEffect(() => {
    const p = cat.datos?.profesionales.find((x) => x.id === profesionalInicial);
    if (p && !especialidadId) {
      setEspecialidadId(p.especialidadIds[0] ?? "");
      setProfesionalId(p.id);
    }
  }, [cat.datos, profesionalInicial, especialidadId]);

  const reservar = useAccion(async () => {
    if (!hueco) return;
    const r = await apiCitas.reservar({
      profesionalId,
      servicioId,
      sedeId: hueco.sedeId,
      inicio: hueco.inicio,
      motivo,
      pacienteId: paraAdministracion ? pacienteId : undefined,
    });
    setHecho({ inicio: r.inicio, estado: r.estado });
  });

  const c = cat.datos;
  const servicios = useMemo(() => c?.servicios.filter((s) => s.especialidadId === especialidadId) ?? [], [c, especialidadId]);
  const profesionales = useMemo(
    () => c?.profesionales.filter((p) => p.especialidadIds.includes(especialidadId)) ?? [],
    [c, especialidadId],
  );
  const profesional = c?.profesionales.find((p) => p.id === profesionalId);
  const sedesProf = c?.sedes.filter((s) => profesional?.sedeIds.includes(s.id)) ?? [];
  const pacientesFiltrados = (pacs.datos?.pacientes ?? []).filter((p) => p.estado === "activo").slice(0, 8);
  const paciente = elegido;

  // Si una reserva falla porque el hueco se acaba de ocupar, se vuelve a elegir.
  const huecoOcupado = reservar.error?.codigo === "HUECO_OCUPADO";
  const [refresco, setRefresco] = useState(0);
  useEffect(() => {
    if (huecoOcupado) {
      setHueco(null);
      setRefresco((r) => r + 1);
    }
  }, [huecoOcupado]);

  if (hecho) {
    return (
      <Tarjeta className="mx-auto max-w-lg text-center">
        <div className="py-6">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CircleCheck className="size-7" aria-hidden />
          </div>
          <h2 className="text-lg font-semibold">Cita reservada</h2>
          <p className="mt-1 text-sm text-suave capitalize">
            {formatoFechaLarga(hecho.inicio)} · {formatoHora(hecho.inicio)}
          </p>
          <p className="mt-1 text-sm text-tenue">
            {profesional && `${profesional.titulo} ${profesional.nombre} ${profesional.apellidos}`} ·{" "}
            {c?.sedes.find((s) => s.id === hueco?.sedeId)?.nombre}
          </p>
          <p className="mt-3 text-xs text-tenue">
            {hecho.estado === "pendiente" ? "La clínica la confirmará en breve. " : ""}Se ha enviado un aviso por correo.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Boton variante="secundario" onClick={() => router.push(volver)}>
              Ver citas
            </Boton>
            <Boton onClick={() => window.location.reload()}>Pedir otra</Boton>
          </div>
        </div>
      </Tarjeta>
    );
  }

  return (
    <ConEstados
      cargando={cat.cargando}
      error={cat.error}
      datos={cat.datos}
      reintentar={cat.recargar}
      esqueleto={<Esqueleto className="h-96 rounded-2xl" />}
    >
      {(c) => (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {paraAdministracion && (
              <Paso n={0} titulo="Paciente" listo={!!paciente}>
                {paciente ? (
                  <div className="flex items-center justify-between rounded-xl bg-superficie-2 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold">
                        {paciente.nombre} {paciente.apellidos}
                      </p>
                      <p className="text-xs text-tenue">
                        {paciente.documento} · {paciente.telefono}
                      </p>
                    </div>
                    <Boton variante="fantasma" tamano="sm" onClick={() => (setPacienteId(""), setElegido(null))}>
                      Cambiar
                    </Boton>
                  </div>
                ) : (
                  <>
                    <Buscador valor={busca} cambiar={setBusca} placeholder="Nombre, apellidos o DNI…" etiqueta="Buscar paciente" />
                    <ul className="mt-2 divide-y divide-borde rounded-xl border border-borde">
                      {pacientesFiltrados.map((p) => (
                        <li key={p.id}>
                          <button
                            onClick={() => (setPacienteId(p.id), setElegido(p))}
                            className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-superficie-2"
                          >
                            <Avatar nombre={`${p.nombre} ${p.apellidos}`} tamano="sm" />
                            <span className="text-sm">
                              {p.nombre} {p.apellidos} <span className="text-xs text-tenue">· {p.documento}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                      {!pacientesFiltrados.length && <li className="px-3 py-4 text-center text-xs text-tenue">Sin coincidencias.</li>}
                    </ul>
                  </>
                )}
              </Paso>
            )}

            <Paso n={1} titulo="¿Qué necesitas?" listo={!!servicioId}>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Especialidad">
                {c.especialidades.map((e) => (
                  <button
                    key={e.id}
                    role="radio"
                    aria-checked={especialidadId === e.id}
                    onClick={() => {
                      setEspecialidadId(e.id);
                      setServicioId("");
                      setProfesionalId("");
                      setHueco(null);
                    }}
                    className={cx(
                      "h-9 rounded-xl border px-3.5 text-sm font-medium transition-colors",
                      especialidadId === e.id
                        ? "border-marca-500 bg-marca-50 text-marca-700 dark:bg-marca-900/40 dark:text-marca-200"
                        : "border-borde hover:bg-superficie-2",
                    )}
                  >
                    {e.nombre}
                  </button>
                ))}
              </div>
              {especialidadId && (
                <div className="mt-4">
                  <Selector
                    etiqueta="Servicio"
                    value={servicioId}
                    onChange={(e) => setServicioId(e.target.value)}
                    vacio="Elige un servicio"
                    opciones={servicios.map((s) => ({ valor: s.id, texto: `${s.nombre} · ${s.duracionMin} min` }))}
                  />
                </div>
              )}
            </Paso>

            {servicioId && (
              <Paso n={2} titulo="Profesional" listo={!!profesionalId}>
                {profesionales.length ? (
                  <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Profesional">
                    {profesionales.map((p) => (
                      <button
                        key={p.id}
                        role="radio"
                        aria-checked={profesionalId === p.id}
                        onClick={() => {
                          setProfesionalId(p.id);
                          setHueco(null);
                          setSedeId("");
                        }}
                        className={cx(
                          "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                          profesionalId === p.id
                            ? "border-marca-500 bg-marca-50/60 dark:bg-marca-900/30"
                            : "border-borde hover:bg-superficie-2",
                        )}
                      >
                        <Avatar nombre={`${p.nombre} ${p.apellidos}`} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {p.titulo} {p.nombre} {p.apellidos}
                          </span>
                          <span className="block truncate text-xs text-tenue">
                            {c.sedes
                              .filter((s) => p.sedeIds.includes(s.id))
                              .map((s) => s.nombre)
                              .join(" · ")}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <Vacio compacto titulo="No hay profesionales para este servicio" icono={<Stethoscope className="size-5" />} />
                )}
              </Paso>
            )}

            {profesionalId && (
              <Paso n={3} titulo="Día y hora" listo={!!hueco}>
                {sedesProf.length > 1 && (
                  <div className="mb-4 max-w-xs">
                    <Selector
                      etiqueta="Sede"
                      value={sedeId}
                      onChange={(e) => {
                        setSedeId(e.target.value);
                        setHueco(null);
                      }}
                      vacio="Cualquier sede"
                      opciones={sedesProf.map((s) => ({ valor: s.id, texto: s.nombre }))}
                    />
                  </div>
                )}
                {huecoOcupado && (
                  <div className="mb-3">
                    <Aviso tono="aviso">{reservar.error?.message}</Aviso>
                  </div>
                )}
                <SelectorHuecos
                  key={`${profesionalId}-${sedeId}-${refresco}`}
                  profesionalId={profesionalId}
                  sedeId={sedeId || undefined}
                  sedes={c.sedes}
                  elegido={hueco}
                  elegir={(h) => {
                    setHueco(h);
                    reservar.setError(null);
                  }}
                  inicial={fechaInicial}
                />
              </Paso>
            )}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <Tarjeta titulo="Resumen">
              <dl className="space-y-3 text-sm">
                {paraAdministracion && (
                  <div>
                    <dt className="text-xs text-tenue">Paciente</dt>
                    <dd className="font-medium">{paciente ? `${paciente.nombre} ${paciente.apellidos}` : "—"}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-tenue">Servicio</dt>
                  <dd className="font-medium">{c.servicios.find((s) => s.id === servicioId)?.nombre ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-tenue">Profesional</dt>
                  <dd className="font-medium">
                    {profesional ? `${profesional.titulo} ${profesional.nombre} ${profesional.apellidos}` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-tenue">Cuándo</dt>
                  <dd className="font-medium capitalize">
                    {hueco ? `${formatoFechaLarga(hueco.inicio)}, ${formatoHora(hueco.inicio)}` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-tenue">Dónde</dt>
                  <dd className="font-medium">{hueco ? c.sedes.find((s) => s.id === hueco.sedeId)?.nombre : "—"}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <AreaTexto
                  etiqueta="Motivo de la consulta (opcional)"
                  ayuda="Solo lo verá tu profesional."
                  rows={3}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  maxLength={500}
                />
              </div>
              {reservar.error && !huecoOcupado && (
                <div className="mt-3">
                  <Aviso tono="peligro">{reservar.error.message}</Aviso>
                </div>
              )}
              <Boton
                className="mt-4 w-full"
                tamano="lg"
                disabled={!hueco || (paraAdministracion && !pacienteId)}
                cargando={reservar.enviando}
                onClick={() => void reservar.ejecutar()}
              >
                Confirmar reserva
              </Boton>
            </Tarjeta>
          </div>
        </div>
      )}
    </ConEstados>
  );
}
