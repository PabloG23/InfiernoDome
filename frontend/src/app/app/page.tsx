"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, type BookingDTO } from "@/lib/api";
import { Badge, Button, Panel, SectionHeader } from "@/components/ui";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("es-MX", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function MemberAppPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [fetching, setFetching] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    try {
      const list = await apiFetch<BookingDTO[]>("/api/classes/my-bookings", { token });
      setBookings(list);
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    } else if (user && token) {
      loadBookings();
    }
  }, [loading, user, token, router, loadBookings]);

  async function handleCancel(bookingId: string) {
    if (!token) return;
    setBusyId(bookingId);
    setMsg(null);
    try {
      await apiFetch<void>(`/api/classes/bookings/${bookingId}`, {
        method: "DELETE",
        token,
      });
      setMsg("Reserva cancelada. Si había alguien en lista de espera, fue promovido automáticamente.");
      await loadBookings();
    } finally {
      setBusyId(null);
    }
  }

  if (loading || !user) {
    return (
      <section className="max-w-5xl mx-auto px-4 py-16 font-mono text-xs text-dome-muted">
        Cargando tu portal de socio...
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SectionHeader
        eyebrow="Portal Socio // PWA"
        title={`Hola, ${user.fullName}`}
        subtitle="Presenta tu código de acceso en recepción al llegar a tu clase funcional."
        actions={
          <Link
            href="/clases"
            className="min-h-[44px] px-4 py-2 inline-flex items-center bg-dome-ember hover:bg-dome-emberBright text-white font-mono text-xs font-bold uppercase"
          >
            Reservar Otra Clase →
          </Link>
        }
      />

      {msg && (
        <div className="p-3.5 border-l-4 border-dome-turf bg-dome-surface border-y border-r border-dome-border font-mono text-xs text-white">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* TARJETA DE PASE QR */}
        <Panel variant="ember" className="lg:col-span-5 space-y-5 text-center">
          <div className="flex items-center justify-between border-b border-dome-border pb-3">
            <div className="flex items-center gap-2">
              <img
                src="/logo-infierno-dome.png"
                alt="Infierno Dome"
                className="h-8 w-8 object-contain"
              />
              <span className="font-mono text-xs text-dome-ember font-bold uppercase">
                Pase de Acceso
              </span>
            </div>
            <Badge variant="turf">Activo</Badge>
          </div>

          <div className="space-y-2">
            <div className="font-display text-2xl text-white uppercase">
              {user.fullName}
            </div>
            <div className="font-mono text-xs text-dome-muted">{user.email}</div>
          </div>

          {/* Código visual de Check-in */}
          <div className="bg-white text-dome-bg p-5 max-w-[240px] mx-auto space-y-2">
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#52525B]">
              CHECK-IN RECEPCIÓN
            </div>
            <div className="font-mono text-sm font-bold break-all border-y border-[#E4E4E7] py-3">
              {user.qrMemberCode}
            </div>
            <div className="font-mono text-[10px] text-[#52525B]">
              INFIERNO DOME · ID ÚNICO
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {user.roles.map((r) => (
              <Badge key={r} variant="steel">
                {r}
              </Badge>
            ))}
          </div>
        </Panel>

        {/* MIS RESERVAS ACTIVAS */}
        <div className="lg:col-span-7 space-y-4">
          <div className="font-mono text-xs uppercase text-dome-muted font-bold">
            Mis Próximas Clases ({bookings.length})
          </div>

          {fetching ? (
            <Panel variant="surface">
              <div className="font-mono text-xs text-dome-muted">Cargando reservas...</div>
            </Panel>
          ) : bookings.length === 0 ? (
            <Panel variant="surface" className="space-y-3">
              <p className="text-sm text-dome-muted">
                Aún no tienes clases reservadas.
              </p>
              <Link
                href="/clases"
                className="min-h-[44px] px-4 py-2 inline-flex items-center bg-dome-ember text-white font-mono text-xs font-bold uppercase"
              >
                Explorar Horarios →
              </Link>
            </Panel>
          ) : (
            <div className="border border-dome-border bg-dome-surface divide-y divide-dome-border">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-2xl text-white uppercase">
                        {b.session.disciplineName}
                      </span>
                      <Badge
                        variant={
                          b.status === "CHECKED_IN" || b.status === "CONFIRMED"
                            ? "turf"
                            : "ember"
                        }
                      >
                        {b.status === "WAITLIST"
                          ? `ESPERA #${b.waitlistPosition}`
                          : b.status}
                      </Badge>
                    </div>
                    <div className="font-mono text-xs text-dome-muted uppercase">
                      {formatDateTime(b.session.startAt)} · {b.session.zone} ·{" "}
                      {b.session.coachName}
                    </div>
                  </div>

                  {b.status !== "CHECKED_IN" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === b.id}
                      onClick={() => handleCancel(b.id)}
                      className="min-h-[44px] shrink-0"
                    >
                      {busyId === b.id ? "Cancelando..." : "Cancelar"}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
