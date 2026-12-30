"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navItems = [
  { href: "/clases", label: "01. Clases" },
  { href: "/academia", label: "02. Pingos Academy" },
  { href: "/torneos", label: "03. Torneos" },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-dome-bg/95 backdrop-blur-md border-b border-dome-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        {/* Marca Oficial */}
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3 min-w-0"
        >
          <img
            src="/logo-infierno-dome.jpg"
            alt="Infierno Dome Logo Oficial"
            className="h-11 w-11 sm:h-14 sm:w-14 object-contain logo-blend shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-xl sm:text-2xl leading-none tracking-wider text-white uppercase truncate">
              INFIERNO <span className="text-dome-ember">DOME</span>
            </div>
            <div className="font-mono text-[10px] text-dome-muted uppercase tracking-widest mt-0.5 hidden sm:block">
              Funcional · Academia · Torneos
            </div>
          </div>
        </Link>

        {/* Navegación Desktop */}
        <nav className="hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-wider">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition-colors py-1 border-b-2 ${
                  active
                    ? "text-white border-dome-ember font-bold"
                    : "text-dome-muted border-transparent hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Acciones Desktop + Toggle Móvil */}
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 border border-[#3F3F46] bg-dome-surface hover:border-white font-mono text-xs uppercase tracking-wider text-white transition-colors"
          >
            Acceso Socios
          </Link>
          <Link
            href="/clases"
            className="hidden md:inline-flex items-center justify-center px-4 py-2 bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Reservar →
          </Link>

          {/* Botón Menú Móvil (min 44x44px) */}
          <button
            type="button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] border border-dome-border bg-dome-surface text-white font-mono text-xs uppercase cursor-pointer"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Panel Desplegable Móvil */}
      {menuOpen && (
        <div className="md:hidden border-t border-dome-border bg-dome-bg px-4 py-4 space-y-2">
          <nav className="flex flex-col divide-y divide-dome-border border border-dome-border bg-dome-surface">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`min-h-[48px] px-4 flex items-center justify-between font-mono text-xs uppercase tracking-wider ${
                    active ? "text-dome-ember font-bold bg-dome-bg" : "text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-dome-muted">→</span>
                </Link>
              );
            })}
          </nav>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center justify-center border border-[#3F3F46] bg-dome-surface font-mono text-xs uppercase tracking-wider text-white"
            >
              Acceso Socios
            </Link>
            <Link
              href="/clases"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center justify-center bg-dome-ember font-mono text-xs font-bold uppercase tracking-wider text-white"
            >
              Reservar →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
