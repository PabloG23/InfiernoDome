import Link from "next/link";
import { Badge, Panel } from "@/components/ui";

export default function HomePage() {
  return (
    <div className="min-w-0">
      {/* BLOQUE 1: HERO CINEMATOGRÁFICO ASIMÉTRICO (RESPONSIVO) */}
      <section className="hero-bg relative border-b border-dome-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-12 flex flex-col justify-between gap-8">
          {/* Etiqueta superior */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-dome-bg/90 border border-dome-border font-mono text-[11px] sm:text-xs uppercase tracking-widest text-dome-steel">
              <span className="w-1.5 h-1.5 bg-dome-turf shrink-0" />
              Domo Techado · Pasto Sintético Nocturno · Zona Funcional
            </div>
            <div className="hidden sm:flex items-center gap-2 font-mono text-[11px] text-dome-muted uppercase">
              <span className="w-2.5 h-2.5 bg-dome-ember" />
              Temporada 2026
            </div>
          </div>

          {/* Split Principal: Izquierda Titular / Derecha Telemetría en Vivo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src="/logo-infierno-dome.jpg"
                  alt="Escudo Oficial Infierno Dome"
                  className="h-20 w-20 sm:h-28 sm:w-28 object-contain logo-blend shrink-0"
                />
                <div className="font-mono text-xs uppercase tracking-widest">
                  <div className="text-dome-ember font-bold">ARENA OFICIAL</div>
                  <div className="text-dome-muted mt-1">
                    ENTRENAMIENTO · FORMACIÓN · COMPETENCIA
                  </div>
                </div>
              </div>

              <h1 className="font-display text-5xl sm:text-7xl lg:text-[6.2rem] leading-[0.92] text-white uppercase">
                BIENVENIDO
                <br />
                AL <span className="text-dome-ember">INFIERNO.</span>
              </h1>

              <p className="text-sm sm:text-lg text-dome-steel max-w-xl leading-relaxed font-medium">
                Aquí no se viene a pasar el rato. Clases funcionales con cupo controlado, academia infantil con métricas reales de evolución y la liga nocturna bajo domo más intensa de la zona.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/clases"
                  className="min-h-[48px] px-6 py-3.5 inline-flex items-center justify-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors"
                >
                  Reservar Clase Muestra →
                </Link>
                <a
                  href="#ejes"
                  className="min-h-[48px] px-6 py-3.5 inline-flex items-center justify-center border border-[#3F3F46] bg-dome-bg/85 hover:border-white font-mono text-xs sm:text-sm uppercase tracking-wider text-white transition-colors"
                >
                  Explorar Los 3 Ejes ↓
                </a>
              </div>
            </div>

            {/* Tarjeta de Telemetría en Vivo */}
            <div className="lg:col-span-5">
              <Panel variant="ember" className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-dome-border pb-3">
                  <span className="font-mono text-xs uppercase tracking-widest text-dome-ember font-bold flex items-center gap-2">
                    <span className="w-2 h-2 bg-dome-ember rounded-full animate-pulse" />
                    Siguiente Sesión Hoy
                  </span>
                  <span className="font-mono text-xs text-dome-turf font-bold">
                    CANCHA TURF B
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-display text-2xl sm:text-3xl text-white tracking-wide uppercase">
                      CROSS-INFIERNO HIIT
                    </div>
                    <div className="font-mono text-xs text-dome-muted mt-1">
                      50 MIN · CUPO CONTROLADO · INTENSIDAD ALTA
                    </div>
                  </div>
                  <div className="font-mono text-2xl sm:text-3xl font-bold text-white shrink-0">
                    19:00
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-dome-muted">CAPACIDAD EN VIVO</span>
                    <span className="text-dome-ember font-bold">14 / 16 · QUEDAN 02</span>
                  </div>
                  <div className="w-full h-2 bg-dome-border overflow-hidden">
                    <div className="h-full bg-dome-ember w-[87.5%]" />
                  </div>
                </div>

                <Link
                  href="/clases"
                  className="min-h-[44px] w-full py-3 inline-flex items-center justify-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  Ver Parrilla y Apartar Lugar →
                </Link>
              </Panel>
            </div>
          </div>

          {/* Franja de indicadores rápidos */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-dome-border pt-6 gap-6 font-mono">
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">16</div>
              <div className="text-[11px] text-dome-muted uppercase mt-0.5">
                Cupo Máx. por Sesión
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">6 EJES</div>
              <div className="text-[11px] text-dome-muted uppercase mt-0.5">
                Radar Progreso Infantil
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-dome-turf">SPEI / QR</div>
              <div className="text-[11px] text-dome-muted uppercase mt-0.5">
                Cobro y Check-In 10 Seg
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-dome-ember">LEAGUEOS</div>
              <div className="text-[11px] text-dome-muted uppercase mt-0.5">
                Motor Torneos En Vivo
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BLOQUE 2: SELECTOR MONUMENTAL DE LOS 3 EJES */}
      <section id="ejes" className="py-16 sm:py-24 border-b border-dome-border grid-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="border-b border-dome-border pb-6 space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-dome-ember font-bold">
              Elige Tu Arena // 3 Ejes Independientes
            </div>
            <h2 className="font-display text-4xl sm:text-5xl text-white uppercase leading-none">
              ¿A QUÉ VIENES HOY AL INFIERNO?
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* EJE 1: CLASES FUNCIONALES */}
            <div className="bg-dome-bg border border-dome-border hover:border-dome-ember transition-colors flex flex-col justify-between p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-dome-ember font-bold uppercase tracking-widest">
                    01 // Funcional
                  </span>
                  <Badge variant="ember" pulseDot>Cupos Hoy</Badge>
                </div>

                <h3 className="font-display text-3xl sm:text-4xl text-white uppercase">
                  Clases Funcionales
                </h3>
                <p className="text-sm text-dome-muted leading-relaxed">
                  Entrenamientos de 50 minutos con cupo real controlado, lista de espera automática y acceso inmediato con tu pase QR.
                </p>

                <div className="border-t border-dome-border pt-4 space-y-2 font-mono text-xs">
                  <div className="flex justify-between text-dome-steel">
                    <span>07:00 · ENGINE &amp; BOX</span>
                    <span className="text-dome-turf">04 LUGARES</span>
                  </div>
                  <div className="flex justify-between text-dome-steel">
                    <span>19:00 · CROSS-INFIERNO</span>
                    <span className="text-dome-ember font-bold">ÚLTIMOS 02</span>
                  </div>
                  <div className="flex justify-between text-dome-steel">
                    <span>20:00 · FUERZA &amp; POTENCIA</span>
                    <span className="text-dome-turf">05 LUGARES</span>
                  </div>
                </div>
              </div>

              <Link
                href="/clases"
                className="min-h-[48px] w-full inline-flex items-center justify-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Ir a Clases y Horarios →
              </Link>
            </div>

            {/* EJE 2: FC PINGOS ACADEMY */}
            <div className="bg-dome-bg border border-dome-border hover:border-dome-ember transition-colors flex flex-col justify-between p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-dome-ember font-bold uppercase tracking-widest">
                    02 // Cantera Oficial
                  </span>
                  <Badge variant="steel">Sub-6 a Sub-14</Badge>
                </div>

                <div className="flex items-center gap-4">
                  <img
                    src="/logo-pingos-academy.jpg"
                    alt="Escudo Oficial FC Pingos Academy"
                    className="h-16 w-16 object-contain logo-blend shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-3xl sm:text-4xl text-white uppercase leading-none">
                      FC Pingos Academy
                    </h3>
                    <div className="font-mono text-[10px] text-dome-muted uppercase tracking-widest mt-1">
                      Sede Oficial: Infierno Dome
                    </div>
                  </div>
                </div>

                <p className="text-sm text-dome-muted leading-relaxed">
                  Formación deportiva real con control de asistencia diario, partidos externos y la <strong>Pingos Player Card</strong> de evolución para papás.
                </p>

                <div className="player-card-shell p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] text-dome-ember uppercase font-bold">
                      Pingos Player Card
                    </div>
                    <div className="font-display text-xl text-white uppercase mt-0.5">
                      RADAR 6 EJES + STORY 9:16
                    </div>
                    <div className="font-mono text-[11px] text-dome-muted">
                      Técnica · Físico · Táctica · Disciplina
                    </div>
                  </div>
                  <img
                    src="/logo-pingos-academy.jpg"
                    alt="FC Pingos Academy"
                    className="h-12 w-12 object-contain logo-blend shrink-0"
                  />
                </div>
              </div>

              <Link
                href="/academia"
                className="min-h-[48px] w-full inline-flex items-center justify-center border border-[#3F3F46] bg-dome-surface hover:border-dome-ember hover:text-dome-ember text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Entrar a FC Pingos Academy →
              </Link>
            </div>

            {/* EJE 3: TORNEOS NOCTURNOS (LEAGUEOS) */}
            <div className="bg-dome-bg border border-dome-border hover:border-dome-turf transition-colors flex flex-col justify-between p-6 space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-dome-turf font-bold uppercase tracking-widest">
                    03 // Torneos
                  </span>
                  <Badge variant="turf" pulseDot>LeagueOS En Vivo</Badge>
                </div>

                <h3 className="font-display text-3xl sm:text-4xl text-white uppercase">
                  Torneos Nocturnos
                </h3>
                <p className="text-sm text-dome-muted leading-relaxed">
                  Liga oficial bajo domo con tablas de posiciones, líderes de goleo, cédulas digitales, liguillas e inscripción de equipos en tiempo real.
                </p>

                <div className="border-t border-dome-border pt-4 space-y-2 font-mono text-xs">
                  <div className="text-[11px] text-dome-turf uppercase font-bold">
                    ● Próximo Partido Estelar · Cancha 1
                  </div>
                  <div className="flex items-center justify-between bg-dome-surface border border-dome-border p-3">
                    <span className="text-white font-bold">DIABLOS FC</span>
                    <span className="text-dome-muted px-2">VS</span>
                    <span className="text-white font-bold">FURIA ROJA 7</span>
                  </div>
                </div>
              </div>

              <Link
                href="/torneos"
                className="min-h-[48px] w-full inline-flex items-center justify-center border border-dome-turf bg-dome-turf/15 hover:bg-dome-turf/25 text-dome-turf font-mono text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Ver Tablas y Jornadas →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BLOQUE 3: CIERRE DE CONVERSIÓN LOCAL + PWA */}
      <section className="py-14 sm:py-20 bg-[#08080A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Panel variant="surface" className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase tracking-widest text-dome-ember font-bold">
                Visítanos // Horario del Domo
              </div>
              <h3 className="font-display text-3xl text-white uppercase">
                VEN A CONOCER LA CANCHA Y TU PRIMERA CLASE
              </h3>
              <p className="text-sm text-dome-muted leading-relaxed">
                Lunes a Viernes de 06:30 a 22:30 hrs · Sábados y Domingos de 08:00 a 20:00 hrs. Pasto sintético profesional techado y zona funcional equipada.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/clases"
                className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase tracking-wider"
              >
                Agendar Visita / Clase Muestra →
              </Link>
              <Link
                href="/login"
                className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center border border-[#3F3F46] hover:border-white text-white font-mono text-xs uppercase tracking-wider"
              >
                Ya soy Socio (Abrir Mi QR)
              </Link>
            </div>
          </Panel>

          <Panel variant="default" className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <Badge variant="turf">App Web Instalable (PWA)</Badge>
              <h3 className="font-display text-2xl sm:text-3xl text-white uppercase">
                TU ACCESO EN 1 TOQUE, SIN APP STORE
              </h3>
              <p className="text-xs sm:text-sm text-dome-muted leading-relaxed">
                Agrega <strong>Infierno Dome</strong> a la pantalla de inicio de tu celular para reservar clases, mostrar tu QR en recepción (incluso sin señal) y revisar la Player Card de tus hijos.
              </p>
            </div>
            <div className="font-mono text-[11px] text-dome-steel border-t border-dome-border pt-3">
              ANDROID: &ldquo;Instalar App&rdquo; · IPHONE: Compartir ↑ → Agregar a inicio
            </div>
          </Panel>
        </div>
      </section>
    </div>
  );
}
