export default function TorneosPage() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <div className="border-b border-dome-border pb-6 space-y-2">
        <div className="font-mono text-xs text-dome-turf uppercase tracking-widest font-bold">
          Eje 03 // Powered by LeagueOS
        </div>
        <h1 className="font-display text-4xl sm:text-5xl text-white uppercase">
          Torneos Nocturnos Infierno Dome
        </h1>
        <p className="text-sm text-dome-muted max-w-2xl">
          Consumirá en tiempo real tu API productiva de <code className="font-mono text-white">LeagueOS</code> vía <code className="font-mono text-dome-turf">X-Tenant-ID</code> (<code className="font-mono text-white">src/lib/leagueos.ts</code>).
        </p>
      </div>
      <div className="border border-dome-border bg-dome-surface p-6 font-mono text-xs text-dome-muted">
        Configura <code className="text-white">NEXT_PUBLIC_LEAGUEOS_API_URL</code> y <code className="text-white">NEXT_PUBLIC_LEAGUEOS_TENANT_ID</code> en <code className="text-white">.env.local</code> para ver tablas, jornadas y goleadores en vivo.
      </div>
    </section>
  );
}
