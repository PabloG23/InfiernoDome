import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      {/* HERO ASIMÉTRICO CON IDENTIDAD OFICIAL */}
      <section className="hero-bg relative border-b border-dome-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 min-h-[76vh] flex flex-col justify-between gap-12">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 bg-dome-bg/90 border border-dome-border font-mono text-xs uppercase tracking-widest text-dome-steel">
            <span className="w-1.5 h-1.5 bg-dome-turf" />
            Domo Techado · Pasto Sintético Nocturno · Zona Funcional
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8 space-y-6">
              <div className="flex items-center gap-4">
                <img
                  src="/logo-infierno-dome.jpg"
                  alt="Escudo Oficial Infierno Dome"
                  className="h-24 w-24 sm:h-28 sm:w-28 object-contain logo-blend shrink-0"
                />
                <div className="font-mono text-xs uppercase tracking-widest">
                  <div className="text-dome-ember font-bold">ARENA OFICIAL · 2026</div>
                  <div className="text-dome-muted mt-1">3 EJES · 1 SOLA IDENTIDAD</div>
                </div>
              </div>

              <h1 className="font-display text-6xl sm:text-7xl lg:text-[6.2rem] leading-[0.92] text-white uppercase">
                BIENVENIDO
                <br />
                AL <span className="text-dome-ember">INFIERNO.</span>
              </h1>
              <p className="text-base sm:text-lg text-dome-steel max-w-xl leading-relaxed">
                Aquí no se viene a pasar el rato. Clases funcionales con cupo controlado, academia infantil con evolución medible y los torneos nocturnos más intensos de la zona.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/clases"
                  className="px-6 py-3.5 bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors"
                >
                  Explorar Clases Funcionales →
                </Link>
                <Link
                  href="/academia"
                  className="px-6 py-3.5 border border-[#3F3F46] bg-dome-bg/85 hover:border-white font-mono text-xs sm:text-sm uppercase tracking-wider text-white transition-colors"
                >
                  Academia Infantil
                </Link>
                <Link
                  href="/torneos"
                  className="px-6 py-3.5 border border-[#3F3F46] bg-dome-bg/85 hover:border-dome-turf font-mono text-xs sm:text-sm uppercase tracking-wider text-dome-turf transition-colors"
                >
                  Torneos En Vivo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LOS 3 EJES DE INFIERNO DOME */}
      <section className="py-16 sm:py-24 grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/clases"
            className="bg-dome-surface border border-dome-border hover:border-dome-ember p-6 space-y-4 transition-colors group"
          >
            <div className="font-mono text-xs text-dome-ember font-bold uppercase tracking-widest">
              Eje 01 // Funcional
            </div>
            <h2 className="font-display text-3xl text-white uppercase">Clases Funcionales</h2>
            <p className="text-sm text-dome-muted leading-relaxed">
              Horarios diarios, reserva en 1 toque con cupo controlado, lista de espera, acceso QR y pagos con Stripe SPEI o recepción.
            </p>
            <div className="font-mono text-xs text-white uppercase pt-2 group-hover:text-dome-ember">
              Ver horarios y reservar →
            </div>
          </Link>

          <Link
            href="/academia"
            className="bg-dome-surface border border-dome-border hover:border-dome-ember p-6 space-y-4 transition-colors group"
          >
            <div className="font-mono text-xs text-dome-ember font-bold uppercase tracking-widest">
              Eje 02 // Cantera
            </div>
            <h2 className="font-display text-3xl text-white uppercase">Academia Infantil</h2>
            <p className="text-sm text-dome-muted leading-relaxed">
              Formación por categorías, asistencia diaria, Infierno Player Card con radar de 6 atributos y bitácora pública de partidos externos.
            </p>
            <div className="font-mono text-xs text-white uppercase pt-2 group-hover:text-dome-ember">
              Conocer la Academia →
            </div>
          </Link>

          <Link
            href="/torneos"
            className="bg-dome-surface border border-dome-border hover:border-dome-turf p-6 space-y-4 transition-colors group"
          >
            <div className="font-mono text-xs text-dome-turf font-bold uppercase tracking-widest">
              Eje 03 // Powered by LeagueOS
            </div>
            <h2 className="font-display text-3xl text-white uppercase">Torneos Nocturnos</h2>
            <p className="text-sm text-dome-muted leading-relaxed">
              Tablas de posiciones, calendario de jornadas, líderes de goleo, liguillas e inscripción de equipos conectados directo a LeagueOS.
            </p>
            <div className="font-mono text-xs text-white uppercase pt-2 group-hover:text-dome-turf">
              Ver torneo en vivo →
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
