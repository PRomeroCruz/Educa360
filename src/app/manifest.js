/** Manifiesto web: nombre e iconos al añadir Educa360 a la pantalla de inicio. */
export default function manifest() {
  return {
    name: "Educa360 · Portal clínico",
    short_name: "Educa360",
    description: "Pide cita, consulta tu historia y comunícate con tu profesional sanitario.",
    lang: "es",
    start_url: "/panel",
    display: "standalone",
    background_color: "#f5f7f9",
    theme_color: "#0d807b",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
