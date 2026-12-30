export default function ClasesPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <div className="border-b border-dome-border pb-6 space-y-2">
        <div className="font-mono text-xs text-dome-ember uppercase tracking-widest font-bold">
          Eje 01 // Clases Funcionales
        </div>
        <h1 className="font-display text-4xl sm:text-5xl text-white uppercase">
          Parrilla de Entrenamiento
        </h1>
        <p className="text-sm text-dome-muted max-w-2xl">
          Módulo listo para conectarse a <code className="font-mono text-white">/api/public/classes/sessions</code> y reservas autenticadas con bloqueo optimista en PostgreSQL.
        </p>
      </div>
      <div className="border border-dome-border bg-dome-surface p-6 font-mono text-xs text-dome-muted">
        Próximo sprint: conectar sesiones reales desde Spring Boot (`modules/classes`) y flujo de reserva + QR.
      </div>
    </section>
  );
}
