import type { Metadata, Viewport } from "next";
import { Anton, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LiveTicker } from "@/components/LiveTicker";
import { Navbar } from "@/components/Navbar";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "INFIERNO DOME — Funcional, Academia Infantil & Torneos",
  description:
    "Centro deportivo de alto rendimiento: Clases funcionales con cupo controlado, Academia de Fútbol Infantil con evolución real y Torneos Nocturnos.",
  icons: {
    icon: "/logo-infierno-dome.jpg",
    apple: "/logo-infierno-dome.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#050506",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${anton.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="font-sans antialiased bg-dome-bg text-[#F4F4F5] selection:bg-dome-ember selection:text-white min-h-screen flex flex-col">
        <LiveTicker />
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-dome-border bg-[#020203] py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-xs text-[#71717A]">
            <div className="flex items-center gap-3">
              <img
                src="/logo-infierno-dome.jpg"
                alt="Infierno Dome"
                className="h-9 w-9 object-contain logo-blend"
              />
              <span>
                <strong className="text-white">INFIERNO DOME</strong> · CENTRO DEPORTIVO INTEGRAL
              </span>
            </div>
            <div>CLASES FUNCIONALES · ACADEMIA INFANTIL · TORNEOS LEAGUEOS</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
