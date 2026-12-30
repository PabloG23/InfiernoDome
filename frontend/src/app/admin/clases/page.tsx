"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  type DisciplineDTO,
  type RosterItemDTO,
  type SessionDTO,
} from "@/lib/api";
import { Badge, Button, Panel, SectionHeader } from "@/components/ui";

export default function AdminClasesPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [disciplines, setDisciplines] = useState<DisciplineDTO[]>([]);
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [roster, setRoster] = useState<RosterItemDTO[]>([]);
  const [qrInput, setQrInput] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Form nueva sesión
  const [disciplineId, setDisciplineId] = useState("");
  const [sessionDate, setSessionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [startTime, setStartTime] = useState("19:00");
  const [zone, setZone] = useState("Turf B");
  const [maxCapacity, setMaxCapacity] = useState(16);

  const isStaff =
    user?.roles.includes("ADMIN") || user?.roles.includes("COACH");

  const loadBase = useCallback(async () => {
    const [dList, sList] = await Promise.all([
      apiFetch<DisciplineDTO[]>("/api/public/classes/disciplines"),
      apiFetch<SessionDTO[]>("/api/public/classes/sessions"),
    ]);
    setDisciplines(dList);
    setSessions(sList);
    if (dList.length > 0 && !disciplineId) setDisciplineId(dList[0].id);
    if (sList.length > 0 && !selectedSessionId) setSelectedSessionId(sList[0].id);
  }, [disciplineId, selectedSessionId]);

  const loadRoster = useCallback(
    async (sid: string) => {
      if (!token || !sid) return;
      const list = await apiFetch<RosterItemDTO[]>(
        `/api/admin/classes/sessions/${sid}/roster`,
        { token }
      );
      setRoster(list);
    },
    [token]
  );

  useEffect(() => {
    if (!loading && (!user || !isStaff)) {
      router.push("/login");
    } else if (user && isStaff) {
      loadBase().catch((e) => setErr(e.message));
    }
  }, [loading, user, isStaff, router, loadBase]);

  useEffect(() => {
    if (selectedSessionId && token && isStaff) {
      loadRoster(selectedSessionId).catch(() => setRoster([]));
    }
  }, [selectedSessionId, token, isStaff, loadRoster]);

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    if (!token || !disciplineId) return;
    setMsg(null);
    setErr(null);
    try {
      const startAt = new Date(`${sessionDate}T${startTime}:00`).toISOString();
      await apiFetch<SessionDTO>("/api/admin/classes/sessions", {
        method: "POST",
        token,
        body: JSON.stringify({
          disciplineId,
          coachUserId: user?.id,
          sessionDate,
          startAt,
          durationMinutes: 50,
          zone,
          maxCapacity: Number(maxCapacity),
        }),
      });
      setMsg("Sesión creada correctamente y publicada en la parrilla.");
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al crear sesión.");
    }
  }

  async function handleCheckIn(payload: { bookingId?: string; qrMemberCode?: string }) {
    if (!token || !selectedSessionId) return;
    setMsg(null);
    setErr(null);
    try {
      const item = await apiFetch<RosterItemDTO>(
        `/api/admin/classes/sessions/${selectedSessionId}/check-in`,
        { method: "POST", token, body: JSON.stringify(payload) }
      );
      setMsg(`Check-in registrado para ${item.fullName}.`);
      setQrInput("");
      await loadRoster(selectedSessionId);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error en check-in.");
    }
  }

  if (loading || !user || !isStaff) {
    return (
      <section className="max-w-6xl mx-auto px-4 py-16 font-mono text-xs text-dome-muted">
        Verificando permisos de Staff...
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SectionHeader
        eyebrow="Staff Admin // Eje 01 Clases Funcionales"
        title="Gestión de Sesiones & Check-In"
        subtitle="Programa nuevas sesiones, revisa inscritos y valida asistencia con código QR o 1 toque."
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
        {/* CREAR SESIÓN */}
        <Panel variant="surface" className="lg:col-span-5 space-y-4">
          <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
            Programar Nueva Sesión
          </div>
          <form onSubmit={handleCreateSession} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block font-mono text-xs uppercase text-dome-muted">
                Disciplina
              </label>
              <select
                value={disciplineId}
                onChange={(e) => setDisciplineId(e.target.value)}
                className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
              >
                {disciplines.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Fecha
                </label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Hora
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Zona
                </label>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Cupo Máximo
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white"
                />
              </div>
            </div>

            <Button variant="ember" size="lg" fullWidth type="submit">
              Publicar Sesión →
            </Button>
          </form>
        </Panel>

        {/* LISTA DE INSCRITOS Y CHECK-IN QR */}
        <Panel variant="surface" className="lg:col-span-7 space-y-5">
          <div className="space-y-2 border-b border-dome-border pb-4">
            <label className="block font-mono text-xs uppercase text-dome-muted">
              Seleccionar Sesión para Check-In
            </label>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white font-mono"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sessionDate} · {new Date(s.startAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })} · {s.disciplineName} ({s.bookedCount}/{s.maxCapacity})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Escanea o pega código QR del socio..."
              className="flex-1 min-h-[44px] px-3 bg-dome-bg border border-dome-border text-xs font-mono text-white"
            />
            <Button
              variant="turf"
              className="min-h-[44px]"
              onClick={() => handleCheckIn({ qrMemberCode: qrInput })}
              disabled={!qrInput.trim()}
            >
              Check-In QR
            </Button>
          </div>

          <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
            {roster.length === 0 ? (
              <div className="p-4 font-mono text-xs text-dome-muted">
                Sin socios inscritos todavía en esta sesión.
              </div>
            ) : (
              roster.map((item) => (
                <div
                  key={item.bookingId}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-white">
                      {item.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-dome-muted">
                      {item.email} · QR: {item.qrMemberCode.slice(0, 10)}...
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.status === "CHECKED_IN"
                          ? "turf"
                          : item.status === "WAITLIST"
                          ? "ember"
                          : "steel"
                      }
                    >
                      {item.status === "WAITLIST"
                        ? `ESPERA #${item.waitlistPosition}`
                        : item.status}
                    </Badge>
                    {item.status === "CONFIRMED" && (
                      <Button
                        variant="turf"
                        size="sm"
                        className="min-h-[40px]"
                        onClick={() => handleCheckIn({ bookingId: item.bookingId })}
                      >
                        Marcar Asistencia
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </section>
  );
}
