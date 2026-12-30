import Link from "next/link";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 bg-dome-bg/95 backdrop-blur-md border-b border-dome-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          <img
            src="/logo-infierno-dome.jpg"
            alt="Infierno Dome Logo Oficial"
            className="h-12 w-12 sm:h-14 sm:w-14 object-contain logo-blend shrink-0"
          />
          <div>
            <div className="font-display text-xl sm:text-2xl leading-none tracking-wider text-white uppercase">
              INFIERNO <span className="text-dome-ember">DOME</span>
            </div>
            <div className="font-mono text-[10px] text-dome-muted uppercase tracking-widest mt-0.5">
              Funcional · Academia · Torneos
            </div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-wider text-dome-muted">
          <Link href="/clases" className="hover:text-white transition-colors">
            01. Clases
          </Link>
          <Link href="/academia" className="hover:text-white transition-colors">
            02. Academia
          </Link>
          <Link href="/torneos" className="hover:text-white transition-colors">
            03. Torneos
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/clases"
            className="px-4 py-2 bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Reservar →
          </Link>
        </div>
      </div>
    </header>
  );
}
