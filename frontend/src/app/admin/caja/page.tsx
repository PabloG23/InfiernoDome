"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  type DisciplineDTO,
  type ExpiringSubscriptionDTO,
  type InvoiceDTO,
  type PlanDTO,
  type SubscriptionDTO,
} from "@/lib/api";
import { Badge, Button, Panel, SectionHeader, Toast } from "@/components/ui";

function buildWhatsAppUrl(item: ExpiringSubscriptionDTO) {
  const digits = (item.phoneWhatsapp ?? "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `52${digits}` : digits;
  const text = encodeURIComponent(
    `Hola ${item.fullName}, te recordamos que tu ${item.planName} en Infierno Dome ($${Number(item.priceMxn).toLocaleString("es-MX")} MXN) vence el ${item.currentPeriodEnd}. Puedes liquidar en línea por SPEI/tarjeta en https://infiernodome.com/planes o directo en recepción para conservar tu lugar.`
  );
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export default function AdminCajaPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [tab, setTab] = useState<"cash" | "expiring" | "plans">("cash");

  const [plans, setPlans] = useState<PlanDTO[]>([]);
  const [disciplines, setDisciplines] = useState<DisciplineDTO[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDTO[]>([]);
  const [expiring, setExpiring] = useState<ExpiringSubscriptionDTO[]>([]);

  // Cobro en recepción
  const [memberEmail, setMemberEmail] = useState("socio@infiernodome.com");
  const [planId, setPlanId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH_RECEPTION");
  const [notes, setNotes] = useState("");

  // Nuevo plan
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanDiscipline, setNewPlanDiscipline] = useState("");
  const [newPlanPrice, setNewPlanPrice] = useState("1200");

  // Alta rápida socio
  const [qmName, setQmName] = useState("");
  const [qmEmail, setQmEmail] = useState("");
  const [qmPhone, setQmPhone] = useState("");
  const [qmPass, setQmPass] = useState("Infierno2026!");

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.roles.includes("ADMIN");

  const loadData = useCallback(async () => {
    if (!token) return;
    const [pList, dList, invList, expList] = await Promise.all([
      apiFetch<PlanDTO[]>("/api/public/billing/plans"),
      apiFetch<DisciplineDTO[]>("/api/public/classes/disciplines"),
      apiFetch<InvoiceDTO[]>("/api/admin/billing/invoices", { token }),
      apiFetch<ExpiringSubscriptionDTO[]>("/api/admin/billing/expiring?withinDays=5", { token }),
    ]);
    setPlans(pList);
    setDisciplines(dList);
    setInvoices(invList);
    setExpiring(expList);
    if (pList.length > 0 && !planId) setPlanId(pList[0].id);
    if (dList.length > 0 && !newPlanDiscipline) setNewPlanDiscipline(dList[0].id);
  }, [token, planId, newPlanDiscipline]);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.push("/login");
    } else if (user && isAdmin) {
      loadData().catch((e) => setErr(e.message));
    }
  }, [loading, user, isAdmin, router, loadData]);

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!memberEmail.trim() || !memberEmail.includes("@")) {
      setFieldErrors({ memberEmail: "Ingresa el correo válido del socio." });
      return;
    }
    if (!planId) {
      setErr("Selecciona un plan válido.");
      return;
    }
    setFieldErrors({});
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
        `Pago registrado. "${sub.planName}" ACTIVA hasta ${sub.currentPeriodEnd} (día de corte: ${sub.billingAnchorDay}).`
      );
      setNotes("");
      await loadData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al registrar pago.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreatePlan(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const next: Record<string, string> = {};
    if (!newPlanName.trim()) next.newPlanName = "Escribe el nombre del plan.";
    if (!newPlanPrice || Number(newPlanPrice) < 1) next.newPlanPrice = "Ingresa un precio válido.";
    if (Object.keys(next).length > 0) {
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    setMsg(null);
    setErr(null);
    try {
      await apiFetch<PlanDTO>("/api/admin/billing/plans", {
        method: "POST",
        token,
        body: JSON.stringify({
          vertical: "CLASSES",
          disciplineId: newPlanDiscipline || null,
          name: newPlanName,
          description: "Mensualidad con fecha de corte individual.",
          priceMxn: Number(newPlanPrice),
        }),
      });
      setNewPlanName("");
      setMsg("Plan creado y publicado en /planes.");
      await loadData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al crear plan.");
    }
  }

  async function handleQuickMember(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const next: Record<string, string> = {};
    if (!qmName.trim()) next.qmName = "Escribe el nombre del socio.";
    if (!qmEmail.trim() || !qmEmail.includes("@")) next.qmEmail = "Ingresa un correo válido.";
    if (!qmPass || qmPass.length < 6) next.qmPass = "Mínimo 6 caracteres.";
    if (Object.keys(next).length > 0) {
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    setMsg(null);
    setErr(null);
    try {
      await apiFetch("/api/admin/billing/quick-member", {
        method: "POST",
        token,
        body: JSON.stringify({
          fullName: qmName,
          email: qmEmail,
          phoneWhatsapp: qmPhone,
          password: qmPass,
        }),
      });
      setMemberEmail(qmEmail);
      setQmName("");
      setQmEmail("");
      setQmPhone("");
      setMsg("Socio dado de alta. Ya puedes cobrarle su mensualidad en la pestaña Cobrar & Corte.");
      setTab("cash");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al dar de alta socio.");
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
        title="Recepción, Vencimientos & Planes"
        subtitle="Cobros en caja, semáforo de fechas de corte con recordatorio WhatsApp en 1 clic, planes y alta rápida de socios."
        accent="turf"
        actions={
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            {(
              [
                ["cash", "Cobrar & Corte"],
                ["expiring", `Por Vencer (${expiring.length})`],
                ["plans", "Planes & Alta Socio"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[44px] px-3.5 py-2 border font-mono text-xs uppercase cursor-pointer ${
                  tab === key
                    ? "border-dome-ember bg-dome-ember text-white font-bold"
                    : "border-dome-border bg-dome-surface text-dome-muted hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <Toast message={msg} variant="success" onClose={() => setMsg(null)} />
      <Toast message={err} variant="error" onClose={() => setErr(null)} />

      {tab === "cash" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Panel variant="surface" className="lg:col-span-5 space-y-4">
            <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
              Cobrar y Activar en Recepción
            </div>
            <form onSubmit={handleRecordPayment} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Correo del Socio</label>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => {
                    setMemberEmail(e.target.value);
                    setFieldErrors((p) => ({ ...p, memberEmail: "" }));
                  }}
                  className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                    fieldErrors.memberEmail ? "border-dome-ember" : "border-dome-border"
                  } outline-none text-sm text-white`}
                />
                {fieldErrors.memberEmail && (
                  <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.memberEmail}</p>
                )}
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Actividad / Plan</label>
                <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white">
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ${Number(p.priceMxn).toLocaleString("es-MX")} MXN
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Método de Pago</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white">
                  <option value="CASH_RECEPTION">Efectivo en Recepción</option>
                  <option value="TRANSFER_MANUAL">Transferencia Bancaria Directa</option>
                  <option value="CARD_TERMINAL">Terminal Física (Tarjeta)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Notas (Opcional)</label>
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Referencia #8841" className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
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
                    <tr><td colSpan={5} className="p-4 text-dome-muted">Aún no hay cobros registrados.</td></tr>
                  ) : (
                    invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-dome-surface">
                        <td className="p-3">
                          <div className="text-white font-bold">{inv.userFullName}</div>
                          <div className="text-[10px] text-dome-muted">{inv.userEmail}</div>
                        </td>
                        <td className="p-3 text-dome-steel">{inv.concept}</td>
                        <td className="p-3 text-dome-muted">{inv.paymentMethod ?? "—"}</td>
                        <td className="p-3 text-right text-white font-bold">${Number(inv.amountMxn).toLocaleString("es-MX")}</td>
                        <td className="p-3 text-right">
                          <Badge variant={inv.status === "PAID" ? "turf" : "ember"}>{inv.status}</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {tab === "expiring" && (
        <Panel variant="surface" className="space-y-4">
          <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
            Semáforo de Vencimientos (Próximos 5 días y Atrasados)
          </div>
          {expiring.length === 0 ? (
            <div className="font-mono text-xs text-dome-turf">
              Sin suscripciones vencidas ni por vencer en los próximos 5 días.
            </div>
          ) : (
            <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
              {expiring.map((item) => (
                <div key={item.subscriptionId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{item.fullName}</span>
                      <Badge variant={item.daysUntilDue < 0 ? "solidEmber" : "ember"}>
                        {item.daysUntilDue < 0
                          ? `VENCIDA (${Math.abs(item.daysUntilDue)}D)`
                          : item.daysUntilDue === 0
                          ? "VENCE HOY"
                          : `VENCE EN ${item.daysUntilDue}D`}
                      </Badge>
                    </div>
                    <div className="font-mono text-xs text-dome-muted">
                      {item.planName} · ${Number(item.priceMxn).toLocaleString("es-MX")} MXN · Corte día {item.billingAnchorDay} ({item.currentPeriodEnd})
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(item)}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center border border-dome-turf bg-dome-turf/15 text-dome-turf font-mono text-xs font-bold uppercase shrink-0"
                  >
                    Recordatorio WhatsApp →
                  </a>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {tab === "plans" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Panel variant="surface" className="lg:col-span-6 space-y-4">
            <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
              Alta Rápida de Socio en Recepción
            </div>
            <form onSubmit={handleQuickMember} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Nombre Completo</label>
                <input
                  type="text"
                  value={qmName}
                  onChange={(e) => {
                    setQmName(e.target.value);
                    setFieldErrors((p) => ({ ...p, qmName: "" }));
                  }}
                  className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                    fieldErrors.qmName ? "border-dome-ember" : "border-dome-border"
                  } outline-none text-sm text-white`}
                />
                {fieldErrors.qmName && (
                  <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.qmName}</p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Correo</label>
                  <input
                    type="email"
                    value={qmEmail}
                    onChange={(e) => {
                      setQmEmail(e.target.value);
                      setFieldErrors((p) => ({ ...p, qmEmail: "" }));
                    }}
                    className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                      fieldErrors.qmEmail ? "border-dome-ember" : "border-dome-border"
                    } outline-none text-sm text-white`}
                  />
                  {fieldErrors.qmEmail && (
                    <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.qmEmail}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">WhatsApp (10 dígitos)</label>
                  <input type="tel" value={qmPhone} onChange={(e) => setQmPhone(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border outline-none text-sm text-white" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Contraseña Temporal</label>
                <input
                  type="text"
                  value={qmPass}
                  onChange={(e) => {
                    setQmPass(e.target.value);
                    setFieldErrors((p) => ({ ...p, qmPass: "" }));
                  }}
                  className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                    fieldErrors.qmPass ? "border-dome-ember" : "border-dome-border"
                  } outline-none text-sm text-white font-mono`}
                />
                {fieldErrors.qmPass && (
                  <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.qmPass}</p>
                )}
              </div>
              <Button variant="turf" size="lg" fullWidth type="submit">Crear Socio y Pasar a Cobrar →</Button>
            </form>
          </Panel>

          <Panel variant="surface" className="lg:col-span-6 space-y-4">
            <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
              Crear Nuevo Plan / Precio
            </div>
            <form onSubmit={handleCreatePlan} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Nombre del Plan</label>
                <input
                  type="text"
                  value={newPlanName}
                  onChange={(e) => {
                    setNewPlanName(e.target.value);
                    setFieldErrors((p) => ({ ...p, newPlanName: "" }));
                  }}
                  placeholder="Ej. Pase All-Access Infierno"
                  className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                    fieldErrors.newPlanName ? "border-dome-ember" : "border-dome-border"
                  } outline-none text-sm text-white`}
                />
                {fieldErrors.newPlanName && (
                  <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.newPlanName}</p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Disciplina (o Todas)</label>
                  <select value={newPlanDiscipline} onChange={(e) => setNewPlanDiscipline(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white">
                    <option value="">Todas las Disciplinas (Pase General)</option>
                    {disciplines.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Precio MXN / Mes</label>
                  <input
                    type="number"
                    value={newPlanPrice}
                    onChange={(e) => {
                      setNewPlanPrice(e.target.value);
                      setFieldErrors((p) => ({ ...p, newPlanPrice: "" }));
                    }}
                    className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                      fieldErrors.newPlanPrice ? "border-dome-ember" : "border-dome-border"
                    } outline-none text-sm text-white font-mono`}
                  />
                  {fieldErrors.newPlanPrice && (
                    <p className="font-mono text-[11px] text-dome-ember">{fieldErrors.newPlanPrice}</p>
                  )}
                </div>
              </div>
              <Button variant="ember" size="lg" fullWidth type="submit">Publicar Plan →</Button>
            </form>
          </Panel>
        </div>
      )}
    </section>
  );
}
