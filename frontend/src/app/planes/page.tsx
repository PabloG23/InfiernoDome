"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, type CheckoutResponse, type PlanDTO } from "@/lib/api";
import { Badge, Button, Panel, SectionHeader } from "@/components/ui";

export default function PlanesPage() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [plans, setPlans] = useState<PlanDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<PlanDTO[]>("/api/public/billing/plans?vertical=CLASSES")
      .then(setPlans)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function startCheckout(
    planId: string,
    paymentOption: "AUTO_CARD" | "MANUAL_SPEI_OR_CARD"
  ) {
    if (!user || !token) {
      router.push("/login");
      return;
    }
    setBusyKey(`${planId}-${paymentOption}`);
    setError(null);
    try {
      const res = await apiFetch<CheckoutResponse>("/api/billing/checkout", {
        method: "POST",
        token,
        body: JSON.stringify({ planId, paymentOption }),
      });
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar el pago.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <section className="py-12 sm:py-16 grid-bg min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <SectionHeader
          eyebrow="Membresías por Actividad // Corte Individual"
          title="Planes Infierno Dome"
          subtitle="Tu mensualidad te cubre 30 días completos a partir del día que te inscribes. Elige pago domiciliado en tarjeta o paga mes a mes con SPEI / tarjeta manual."
          actions={
            <Badge variant="turf">1ra Clase Muestra Gratis</Badge>
          }
        />

        {error && (
          <Panel variant="surface" className="border-dome-ember">
            <div className="font-mono text-xs text-dome-ember">{error}</div>
          </Panel>
        )}

        {loading ? (
          <Panel variant="surface">
            <div className="font-mono text-xs text-dome-muted">Cargando planes...</div>
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {plans.map((p) => (
              <Panel
                key={p.id}
                variant="default"
                className="flex flex-col justify-between space-y-6 hover:border-dome-ember transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="ember">Mensualidad Actividad</Badge>
                    <span className="font-mono text-xs text-dome-muted uppercase">
                      Corte cada 30 días
                    </span>
                  </div>
                  <h2 className="font-display text-3xl text-white uppercase">
                    {p.name}
                  </h2>
                  <p className="text-sm text-dome-muted leading-relaxed">
                    {p.description}
                  </p>
                  <div className="pt-2 flex items-baseline gap-2 font-mono">
                    <span className="text-3xl sm:text-4xl font-bold text-white">
                      ${Number(p.priceMxn).toLocaleString("es-MX")}
                    </span>
                    <span className="text-xs text-dome-muted uppercase">MXN / MES</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-dome-border">
                  <Button
                    variant="ember"
                    fullWidth
                    className="min-h-[44px]"
                    disabled={busyKey !== null}
                    onClick={() => startCheckout(p.id, "AUTO_CARD")}
                  >
                    {busyKey === `${p.id}-AUTO_CARD`
                      ? "Abriendo Stripe..."
                      : "Domiciliar Tarjeta (Auto Mensual) →"}
                  </Button>
                  <Button
                    variant="outline"
                    fullWidth
                    className="min-h-[44px]"
                    disabled={busyKey !== null}
                    onClick={() => startCheckout(p.id, "MANUAL_SPEI_OR_CARD")}
                  >
                    {busyKey === `${p.id}-MANUAL_SPEI_OR_CARD`
                      ? "Abriendo Stripe..."
                      : "Pagar Solo Este Mes (SPEI o Tarjeta)"}
                  </Button>
                </div>
              </Panel>
            ))}
          </div>
        )}

        <Panel variant="surface" className="font-mono text-xs text-dome-muted space-y-1.5">
          <div className="text-white font-bold uppercase">¿Prefieres pagar en Recepción?</div>
          <p>
            También aceptamos efectivo, transferencia directa o terminal física directo en el domo. El staff activa tus 30 días al instante y queda ligado a tu mismo QR.
          </p>
        </Panel>
      </div>
    </section>
  );
}
