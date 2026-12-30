import { Badge, Panel, SectionHeader } from "@/components/ui";

export default function ClasesPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <SectionHeader
        eyebrow="01 // Clases Funcionales & Reservas"
        title="Parrilla de Entrenamiento"
        subtitle="Módulo listo para conectarse a /api/public/classes/sessions y reservas autenticadas con bloqueo optimista en PostgreSQL."
        actions={<Badge variant="ember" pulseDot>Cupos en tiempo real</Badge>}
      />
      <Panel variant="surface">
        <p className="font-mono text-xs text-dome-muted">
          Próximo sprint: conectar sesiones reales desde Spring Boot (<code className="text-white">modules/classes</code>) y flujo de reserva + QR.
        </p>
      </Panel>
    </section>
  );
}
