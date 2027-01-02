"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  type InvoiceDTO,
  type PlanDTO,
  type SubscriptionDTO,
} from "@/lib/api";
import { Badge, Button, Panel, SectionHeader } from "@/components/ui";

export default function AdminCajaPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [plans, setPlans] = useState<PlanDTO[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDTO[]>([]);
  const [memberEmail, setMemberEmail] = useState("socio@infiernodome.com");
  const [planId, setPlanId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH_RECEPTION");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.roles.includes("ADMIN");

  const loadData = useCallback(async () => {
    if (!token) return;
    const [pList, invList] = await Promise.all([
      apiFetch<PlanDTO[]>("/api/public/billing/plans"),
      apiFetch<InvoiceDTO[]>("/api/admin/billing/invoices", { token }),
    ]);
    setPlans(pList);
    setInvoices(invList);
    if (pList.length > 0 && !planId) setPlanId(pList[0].id);
  }, [token, planId]);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.push("/login");
    } else if (user && isAdmin) {
      loadData().catch((e) => setErr(e.message));
    }
  }, [loading, user, isAdmin, router, loadData]);

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!token || !planId) return;
    setSubmitting(true);
    setMsg(null);
    setErr(null);
    try {
      const sub = await apiFetch<SubscriptionDTO>("/api/admin/billing/record-payment", {
        method: "POST",
        token,
        body: JSON.stringify({ memberEmail, planId, paymentMethod, notes }),
      });
      setMsg(
        `Pago registrado. Suscripción "${sub.planName}" ACTIVA hasta ${sub.currentPeriodEnd} (día de corte: ${sub.billingAnchorDay} de cada mes).`
      );
      setNotes("");
      await loadData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al registrar pago.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user || !isAdmin) {
    return (
      <section className="max-w-6xl mx-auto px-4 py-16 font-mono text-xs text-dome-muted">
        Verificando permisos de Administrador...
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SectionHeader
        eyebrow="Admin Caja // Cobros Híbridos"
        title="Recepción & Corte de Caja"
        subtitle="Registra pagos en efectivo/transferencia/terminal y audita cobros automáticos de Stripe MX en un solo lugar."
        accent="turf"
      />

      {msg && (
        <div className="p-3.5 border-l-4 border-dome-turf bg-dome-surface border-y border-r border-dome-border font-mono text-xs text-white">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3.5 border-l-4 border-dome-ember bg-dome-surface border-y border-r border-dome-border font-mono text-xs text-dome-ember">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Panel variant="surface" className="lg:col-span-5 space-y-4">
          <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
            Cobrar y Activar en Recepción
          </div>
          <form onSubmit={handleRecordPayment} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block font-mono text-xs uppercase text-dome-muted">
                Correo del Socio
              </label>
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-xs uppercase text-dome-muted">
                Actividad / Plan
              </label>
              <select
                value={planId}
                onChange={(e) => setPlanId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ${Number(p.priceMxn).toLocaleString("es-MX")} MXN
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-xs uppercase text-dome-muted">
                Método de Pago
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
              >
                <option value="CASH_RECEPTION">Efectivo en Recepción</option>
                <option value="TRANSFER_MANUAL">Transferencia Bancaria Directa</option>
                <option value="CARD_TERMINAL">Terminal Física (Tarjeta)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-xs uppercase text-dome-muted">
                Notas (Opcional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Referencia transferencia #8841"
                className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
              />
            </div>

            <Button variant="ember" size="lg" fullWidth type="submit" disabled={submitting}>
              {submitting ? "Registrando..." : "Registrar Pago y Activar 30 Días →"}
            </Button>
          </form>
        </Panel>

        <Panel variant="surface" className="lg:col-span-7 space-y-4">
          <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
            Últimos Movimientos ({invoices.length})
          </div>

          <div className="overflow-x-auto border border-dome-border bg-dome-bg">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="bg-dome-surface border-b border-dome-border text-dome-muted uppercase">
                  <th className="p-3">Socio</th>
                  <th className="p-3">Concepto</th>
                  <th className="p-3">Método</th>
                  <th className="p-3 text-right">Monto</th>
                  <th className="p-3 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dome-border">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4 text-dome-muted">
                      Aún no hay cobros registrados.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-dome-surface">
                      <td className="p-3">
                        <div className="text-white font-bold">{inv.userFullName}</div>
                        <div className="text-[10px] text-dome-muted">{inv.userEmail}</div>
                      </td>
                      <td className="p-3 text-dome-steel">{inv.concept}</td>
                      <td className="p-3 text-dome-muted">{inv.paymentMethod ?? "—"}</td>
                      <td className="p-3 text-right text-white font-bold">
                        ${Number(inv.amountMxn).toLocaleString("es-MX")}
                      </td>
                      <td className="p-3 text-right">
                        <Badge variant={inv.status === "PAID" ? "turf" : "ember"}>
                          {inv.status}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </section>
  );
}
