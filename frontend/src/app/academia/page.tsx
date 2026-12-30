import { Badge, Panel } from "@/components/ui";

export default function AcademiaPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-dome-border pb-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <img
            src="/logo-pingos-academy.jpg"
            alt="Escudo Oficial FC Pingos Academy"
            className="h-20 w-20 sm:h-24 sm:w-24 object-contain logo-blend shrink-0"
          />
          <div className="space-y-1.5">
            <div className="font-mono text-xs uppercase tracking-widest text-dome-ember font-bold">
              02 // Cantera Oficial · Sede Infierno Dome
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-white uppercase leading-none">
              FC Pingos Academy
            </h1>
            <p className="text-sm text-dome-muted max-w-2xl">
              Categorías formativas Sub-6 a Sub-14, pase de lista diario, Pingos Player Card con métricas configurables y partidos externos.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ember">Pingos Player Card</Badge>
          <Badge variant="turf">Evaluación Flexible</Badge>
        </div>
      </div>

      <Panel variant="surface">
        <p className="font-mono text-xs text-dome-muted">
          Próximo sprint: conectar bitácora pública de partidos externos, portal de papás (<code className="text-white">/app/cantera</code>) y pase de lista (<code className="text-white">/coach</code>) con <code className="text-white">modules/academy</code>.
        </p>
      </Panel>
    </section>
  );
}
