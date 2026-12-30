import { Button, Panel, SectionHeader } from "@/components/ui";

export default function LoginPage() {
  return (
    <section className="max-w-md mx-auto px-4 py-16 sm:py-24 space-y-8">
      <SectionHeader
        eyebrow="Portal de Socios, Papás & Staff"
        title="Acceso Infierno Dome"
        subtitle="Ingresa con tu correo para abrir tu pase QR, reservar clases o ver la Player Card."
      />
      <Panel variant="surface" className="space-y-4">
        <div className="space-y-1.5">
          <label className="block font-mono text-xs uppercase text-dome-muted">
            Correo Electrónico
          </label>
          <input
            type="email"
            placeholder="socio@infiernodome.com"
            className="w-full min-h-[44px] px-3.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block font-mono text-xs uppercase text-dome-muted">
            Contraseña
          </label>
          <input
            type="password"
            placeholder="••••••••"
            className="w-full min-h-[44px] px-3.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
          />
        </div>
        <Button variant="ember" size="lg" fullWidth type="button">
          Iniciar Sesión →
        </Button>
        <p className="font-mono text-[11px] text-dome-muted text-center">
          Autenticación JWT real se conectará en el siguiente paso (módulo <code className="text-white">auth</code>).
        </p>
      </Panel>
    </section>
  );
}
