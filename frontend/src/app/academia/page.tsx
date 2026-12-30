export default function AcademiaPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <div className="border-b border-dome-border pb-6 space-y-2">
        <div className="font-mono text-xs text-dome-ember uppercase tracking-widest font-bold">
          Eje 02 // Academia de Fútbol Infantil
        </div>
        <h1 className="font-display text-4xl sm:text-5xl text-white uppercase">
          Cantera Infierno &amp; Player Card
        </h1>
        <p className="text-sm text-dome-muted max-w-2xl">
          Módulo listo para conectarse a <code className="font-mono text-white">modules/academy</code> (categorías, asistencia diaria en 30 seg, evaluaciones con métricas configurables y partidos externos).
        </p>
      </div>
      <div className="border border-dome-border bg-dome-surface p-6 font-mono text-xs text-dome-muted">
        Próximo sprint: conectar bitácora pública de partidos externos, portal de papás (`/app/cantera`) y pase de lista (`/coach`).
      </div>
    </section>
  );
}
