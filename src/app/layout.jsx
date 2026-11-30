import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ProveedorSesion } from "@/lib/sesion";
import { AvisoDemo } from "@/components/demo";
import { ProveedorToast } from "@/components/ui/pagina";
import { scriptTema } from "@/lib/tema-script";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const URL_APP = process.env.NEXT_PUBLIC_URL_APP || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(URL_APP),
  applicationName: "Educa360",
  title: { default: "Educa360 · Portal clínico", template: "%s · Educa360" },
  description: "Pide cita, consulta tu historia y comunícate con tu profesional sanitario.",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Educa360",
    title: "Educa360 · Portal clínico",
    description: "Pide cita, consulta tu historia y comunícate con tu profesional sanitario.",
  },
  appleWebApp: { title: "Educa360", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f14" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-dvh font-sans" suppressHydrationWarning>
        {/* Aplica el tema guardado antes de pintar, para evitar el parpadeo. */}
        <Script id="tema" strategy="beforeInteractive">
          {scriptTema}
        </Script>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-superficie focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg"
        >
          Saltar al contenido
        </a>
        <AvisoDemo />
        <ProveedorSesion>
          <ProveedorToast>{children}</ProveedorToast>
        </ProveedorSesion>
      </body>
    </html>
  );
}
