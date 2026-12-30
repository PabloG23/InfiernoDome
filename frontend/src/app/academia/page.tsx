import { Badge, Panel, SectionHeader } from "@/components/ui";

export default function AcademiaPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <SectionHeader
        eyebrow="02 // Academia de Fútbol Infantil"
        title="Cantera Infierno & Player Card"
        subtitle="Categorías formativas, asistencia diaria en 30 seg, evaluaciones con métricas configurables y partidos externos."
        actions={<Badge variant="turf">Evaluación Flexible</Badge>}
      />
      <Panel variant="surface">
        <p className="font-mono text-xs text-dome-muted">
          Próximo sprint: conectar bitácora pública de partidos externos, portal de papás (<code className="text-white">/app/cantera</code>) y pase de lista (<code className="text-white">/coach</code>).
        </p>
      </Panel>
    </section>
  );
}
