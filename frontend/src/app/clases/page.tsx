"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, type BookingDTO, type SessionDTO } from "@/lib/api";
import { Badge, Button, Panel, SectionHeader } from "@/components/ui";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatDayTab(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return d
    .toLocaleDateString("es-MX", { weekday: "short", day: "2-digit" })
    .replace(".", "")
    .toUpperCase();
}

export default function ClasesPage() {
  const router = useRouter();
  const { user, token } = useAuth();
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [myBookings, setMyBookings] = useState<BookingDTO[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<SessionDTO[]>("/api/public/classes/sessions");
      setSessions(list);
      if (list.length > 0 && !selectedDate) {
        setSelectedDate(list[0].sessionDate);
      }
      if (token) {
        const mine = await apiFetch<BookingDTO[]>("/api/classes/my-bookings", { token });
        setMyBookings(mine);
      } else {
        setMyBookings([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo conectar con el backend de Infierno Dome (puerto 8081)."
      );
    } finally {
      setLoading(false);
    }
  }, [token, selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dates = useMemo(
    () => Array.from(new Set(sessions.map((s) => s.sessionDate))).sort(),
    [sessions]
  );

  const activeDate = selectedDate || dates[0] || "";
  const daySessions = useMemo(
    () => sessions.filter((s) => s.sessionDate === activeDate),
    [sessions, activeDate]
  );

  const bookingBySession = useMemo(() => {
    const map = new Map<string, BookingDTO>();
    myBookings.forEach((b) => map.set(b.sessionId, b));
    return map;
  }, [myBookings]);

  async function handleBook(sessionId: string) {
    if (!user || !token) {
      router.push("/login");
      return;
    }
    setBusySessionId(sessionId);
    setFeedback(null);
    setError(null);
    try {
      const booking = await apiFetch<BookingDTO>(
        `/api/classes/sessions/${sessionId}/book`,
        { method: "POST", token }
      );
      setFeedback(
        booking.status === "WAITLIST"
          ? `Sesión llena: quedaste en Lista de Espera (#${booking.waitlistPosition}).`
          : `¡Lugar confirmado en ${booking.session.disciplineName}! Tu pase QR ya está actualizado.`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al reservar lugar.");
    } finally {
      setBusySessionId(null);
    }
  }

  return (
    <section className="py-12 sm:py-16 grid-bg min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <SectionHeader
          eyebrow="01 // Clases Funcionales & Reservas"
          title="Parrilla de Entrenamiento"
          subtitle="Cupos reales protegidos por concurrencia en PostgreSQL. Si una sesión se llena, entra a la lista de espera automática."
          actions={
            dates.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1">
                {dates.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`min-h-[44px] px-3.5 py-2 border font-mono text-xs uppercase cursor-pointer transition-colors ${
                      d === activeDate
                        ? "border-dome-ember bg-dome-ember text-white font-bold"
                        : "border-dome-border bg-dome-surface text-dome-muted hover:text-white"
                    }`}
                  >
                    {formatDayTab(d)}
                  </button>
                ))}
              </div>
            )
          }
        />

        {user && !user.trialClassUsed && (
          <div className="p-3.5 border-l-4 border-dome-turf bg-dome-surface border-y border-r border-dome-border font-mono text-xs text-white flex flex-wrap items-center justify-between gap-2">
            <span>Tienes <strong>1 CLASE MUESTRA GRATIS</strong> disponible para probar cualquier disciplina.</span>
            <Link href="/planes" className="text-dome-turf font-bold uppercase underline">
              Ver Planes →
            </Link>
          </div>
        )}

        {feedback && (
          <div className="p-4 border-l-4 border-dome-turf bg-dome-surface border-y border-r border-dome-border font-mono text-xs text-white flex flex-wrap items-center justify-between gap-3">
            <span>{feedback}</span>
            <Link href="/app" className="text-dome-turf font-bold uppercase underline">
              Abrir Mi Pase QR →
            </Link>
          </div>
        )}

        {error && (
          <Panel variant="surface" className="border-dome-ember space-y-2.5">
            <div className="font-mono text-xs text-dome-ember font-bold uppercase">
              Aviso de Reserva / Membresía
            </div>
            <p className="text-xs sm:text-sm text-dome-steel">{error}</p>
            <Link
              href="/planes"
              className="min-h-[40px] px-4 py-2 inline-flex items-center bg-dome-ember text-white font-mono text-xs font-bold uppercase"
            >
              Ver Planes y Activar Mensualidad →
            </Link>
          </Panel>
        )}

        {loading ? (
          <Panel variant="surface">
            <div className="font-mono text-xs text-dome-muted uppercase animate-pulse">
              Cargando sesiones en tiempo real...
            </div>
          </Panel>
        ) : daySessions.length === 0 ? (
          <Panel variant="surface">
            <div className="font-mono text-xs text-dome-muted">
              No hay sesiones programadas para esta fecha.
            </div>
          </Panel>
        ) : (
          <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
            {daySessions.map((s) => {
              const pct = Math.min(100, (s.bookedCount / s.maxCapacity) * 100);
              const isCritical = s.spotsLeft > 0 && s.spotsLeft <= 3;
              const isFull = s.spotsLeft === 0;
              const myBooking = bookingBySession.get(s.id);

              return (
                <div
                  key={s.id}
                  className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center hover:bg-dome-surface transition-colors"
                >
                  <div className="md:col-span-2 flex items-baseline gap-3 md:block">
                    <div className="font-mono text-2xl sm:text-3xl font-bold text-white">
                      {formatTime(s.startAt)}
                    </div>
                    <div className="font-mono text-[11px] text-[#71717A] uppercase">
                      {s.durationMinutes} MIN · {s.zone}
                    </div>
                  </div>

                  <div className="md:col-span-4 space-y-1">
                    <div className="font-display text-2xl text-white tracking-wide uppercase">
                      {s.disciplineName}
                    </div>
                    <div className="font-mono text-xs text-dome-muted">
                      {s.coachName} ·{" "}
                      <span className="text-white">NIVEL {s.intensityLevel}</span>
                    </div>
                  </div>

                  <div className="md:col-span-3 space-y-1.5 font-mono text-xs">
                    <div>
                      {isFull ? (
                        <span className="text-[#71717A] font-bold">
                          LLENA ({s.bookedCount}/{s.maxCapacity})
                        </span>
                      ) : isCritical ? (
                        <span className="text-dome-ember font-bold">
                          {s.bookedCount}/{s.maxCapacity} · ÚLTIMOS 0{s.spotsLeft}
                        </span>
                      ) : (
                        <span className="text-dome-muted">
                          {s.bookedCount}/{s.maxCapacity} · {s.spotsLeft} DISPONIBLES
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-dome-border">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isFull
                            ? "bg-[#52525B]"
                            : isCritical
                            ? "bg-dome-ember"
                            : "bg-dome-turf"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-3 flex md:justify-end">
                    {myBooking?.status === "CONFIRMED" ||
                    myBooking?.status === "CHECKED_IN" ? (
                      <Link
                        href="/app"
                        className="w-full md:w-48 min-h-[44px] inline-flex items-center justify-center border border-dome-turf bg-dome-turf/15 text-dome-turf font-mono text-xs font-bold uppercase"
                      >
                        ✓ Reservado · Ver QR
                      </Link>
                    ) : myBooking?.status === "WAITLIST" ? (
                      <Badge variant="ember" className="w-full md:w-48 min-h-[44px] justify-center">
                        En Espera #{myBooking.waitlistPosition}
                      </Badge>
                    ) : (
                      <Button
                        variant={isFull ? "outline" : "ember"}
                        className="w-full md:w-48 min-h-[44px]"
                        disabled={busySessionId === s.id}
                        onClick={() => handleBook(s.id)}
                      >
                        {busySessionId === s.id
                          ? "Procesando..."
                          : isFull
                          ? "Lista de Espera"
                          : "Reservar →"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
