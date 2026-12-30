import { Badge, Panel, SectionHeader } from "@/components/ui";

export default function TorneosPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <SectionHeader
        eyebrow="03 // Conectado a Motor LeagueOS · X-Tenant-ID"
        title="Torneos Nocturnos Infierno Dome"
        subtitle="Consumo en tiempo real de tu API productiva de LeagueOS vía src/lib/leagueos.ts."
        accent="turf"
        liveDot
        actions={<Badge variant="turf" pulseDot>LeagueOS Engine</Badge>}
      />
      <Panel variant="surface">
        <p className="font-mono text-xs text-dome-muted">
          Configura <code className="text-white">NEXT_PUBLIC_LEAGUEOS_API_URL</code> y{" "}
          <code className="text-white">NEXT_PUBLIC_LEAGUEOS_TENANT_ID</code> en{" "}
          <code className="text-white">.env.local</code> para renderizar tablas, jornadas y goleadores en vivo.
        </p>
      </Panel>
    </section>
  );
}
