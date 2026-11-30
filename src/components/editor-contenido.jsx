"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, PencilLine, Save, Send, Undo2 } from "lucide-react";
import { contenidos } from "@/lib/datos";
import { ErrorCliente } from "@/lib/api";
import { AreaTexto, Aviso, Boton, Campo, Insignia, Selector, Tarjeta } from "@/components/ui/base";
import { Confirmar } from "@/components/ui/dialogo";
import { Pestanas } from "@/components/ui/tabla";
import { useAvisar } from "@/components/ui/pagina";
import { esquemaContenido, erroresPorCampo } from "@/dominio/esquemas";

/** Vista previa: el mismo aspecto que tendrá en el portal. */
export function VistaContenido({ titulo, resumen, cuerpo, imagenUrl, imagenAlt }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-borde bg-superficie">
      {imagenUrl && <img src={imagenUrl} alt={imagenAlt ?? ""} className="h-56 w-full object-cover" />}
      <div className="p-6">
        <h2 className="text-2xl font-semibold tracking-tight">{titulo || "Sin título"}</h2>
        {resumen && <p className="mt-2 text-base text-suave">{resumen}</p>}
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-texto">
          {cuerpo.split(/\n{2,}/).map((p, i) => (
            <p key={i} className="whitespace-pre-wrap">
              {p}
            </p>
          ))}
        </div>
      </div>
    </article>
  );
}

export function EditorContenido({ contenido }) {
  const router = useRouter();
  const avisar = useAvisar();
  const b = contenido?.borrador;
  const [f, setF] = useState({
    tipo: contenido?.tipo ?? "pagina",
    slug: contenido?.slug ?? "",
    titulo: b?.titulo ?? "",
    resumen: b?.resumen ?? "",
    cuerpo: b?.cuerpo ?? "",
    imagenUrl: b?.imagenUrl ?? "",
    imagenAlt: b?.imagenAlt ?? "",
  });
  const [vista, setVista] = useState("editar");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [confirmar, setConfirmar] = useState(null);
  const [sucio, setSucio] = useState(false);

  useEffect(() => setSucio(true), [f]);
  useEffect(() => setSucio(false), []);

  async function guardar() {
    const v = esquemaContenido.safeParse(f);
    if (!v.success) {
      setErrores(erroresPorCampo(v.error));
      return null;
    }
    setErrores({});
    setError("");
    try {
      if (contenido) {
        await contenidos.guardar(contenido.id, v.data);
        setSucio(false);
        return contenido.id;
      }
      const r = await contenidos.crear(v.data);
      setSucio(false);
      return r.id;
    } catch (e) {
      if (e instanceof ErrorCliente && e.campos) setErrores(e.campos);
      setError(e instanceof Error ? e.message : "No se ha podido guardar.");
      return null;
    }
  }

  async function accion(tipo) {
    setOcupado(tipo);
    try {
      if (tipo === "retirar") {
        await contenidos.retirar(contenido.id);
        avisar("Contenido retirado del portal.");
        router.refresh();
        router.push("/editor/contenidos");
        return;
      }
      const id = await guardar();
      if (!id) return;
      if (tipo === "publicar") {
        await contenidos.publicar(id);
        avisar("Publicado. Ya se ve en el portal.");
        router.push("/editor/contenidos");
      } else {
        avisar("Borrador guardado.");
        if (!contenido) router.replace(`/editor/contenidos/${id}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido completar.");
    } finally {
      setOcupado("");
      setConfirmar(null);
    }
  }

  const c = (k) => ({
    value: f[k],
    onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })),
    error: errores[k],
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <Pestanas
          activa={vista}
          cambiar={setVista}
          pestanas={[
            { valor: "editar", texto: "Editar" },
            { valor: "previa", texto: "Vista previa" },
          ]}
        />
        {error && <Aviso tono="peligro">{error}</Aviso>}
        {vista === "editar" ? (
          <Tarjeta>
            <div className="space-y-4">
              <Campo etiqueta="Título" {...c("titulo")} required />
              <Campo etiqueta="Resumen" {...c("resumen")} ayuda="Una o dos frases. Aparece en la portada." />
              <AreaTexto etiqueta="Texto" rows={12} {...c("cuerpo")} ayuda="Separa los párrafos con una línea en blanco." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo etiqueta="Imagen (URL)" {...c("imagenUrl")} placeholder="https://…" />
                <Campo
                  etiqueta="Texto alternativo de la imagen"
                  {...c("imagenAlt")}
                  ayuda="Obligatorio si hay imagen: describe lo que se ve para quien no puede verla."
                  required={!!f.imagenUrl}
                />
              </div>
            </div>
          </Tarjeta>
        ) : (
          <VistaContenido {...f} />
        )}
      </div>
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Tarjeta titulo="Publicación">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {contenido?.publicado ? <Insignia tono="exito">Publicado</Insignia> : <Insignia>Borrador</Insignia>}
            {sucio && <Insignia tono="aviso">Cambios sin guardar</Insignia>}
          </div>
          <div className="space-y-4">
            <Selector
              etiqueta="Tipo"
              value={f.tipo}
              onChange={(e) => setF((x) => ({ ...x, tipo: e.target.value }))}
              opciones={[
                { valor: "portada", texto: "Portada (destacado)" },
                { valor: "servicio", texto: "Servicio" },
                { valor: "pagina", texto: "Página" },
              ]}
            />
            <Campo etiqueta="Dirección" {...c("slug")} ayuda="Ej. vacunacion-gripe" />
          </div>
          <div className="mt-5 space-y-2">
            <Boton
              className="w-full"
              variante="secundario"
              icono={<Save className="size-4" />}
              cargando={ocupado === "guardar"}
              onClick={() => void accion("guardar")}
            >
              Guardar borrador
            </Boton>
            <Boton
              className="w-full"
              icono={<Send className="size-4" />}
              cargando={ocupado === "publicar"}
              onClick={() => setConfirmar("publicar")}
            >
              Publicar
            </Boton>
            {contenido?.publicado && (
              <Boton className="w-full" variante="fantasma" icono={<Undo2 className="size-4" />} onClick={() => setConfirmar("retirar")}>
                Retirar del portal
              </Boton>
            )}
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs text-tenue">
            {vista === "editar" ? <Eye className="mt-0.5 size-3.5 shrink-0" /> : <PencilLine className="mt-0.5 size-3.5 shrink-0" />}
            Lo publicado no cambia hasta que vuelvas a pulsar «Publicar».
          </p>
        </Tarjeta>
      </div>
      <Confirmar
        abierto={!!confirmar}
        cerrar={() => setConfirmar(null)}
        titulo={confirmar === "publicar" ? "Publicar contenido" : "Retirar del portal"}
        texto={
          confirmar === "publicar"
            ? "Se guardará y será visible para cualquier visitante del portal."
            : "Dejará de verse en el portal. El borrador se conserva."
        }
        textoBoton={confirmar === "publicar" ? "Publicar" : "Retirar"}
        peligro={confirmar === "retirar"}
        cargando={!!ocupado}
        alConfirmar={() => void accion(confirmar)}
      />
    </div>
  );
}
