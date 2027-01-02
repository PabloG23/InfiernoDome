"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  apiFetch,
  type DisciplineDTO,
  type RosterItemDTO,
  type SessionDTO,
} from "@/lib/api";
import { Badge, Button, CreatableSelect, Panel } from "@/components/ui";

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 a 22:00
const SHORT_DAYS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

function getMonday(d: Date) {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function toIsoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, days: number) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function getSessionHour(iso: string) {
  const d = new Date(iso);
  return d.getHours();
}

function getSessionTimeHHMM(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

interface WeeklyCalendarPlannerProps {
  token: string;
  isAdmin: boolean;
  disciplines: DisciplineDTO[];
  onQuickCreateDiscipline: (name: string) => Promise<{ id: string; label: string } | null>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function WeeklyCalendarPlanner({
  token,
  isAdmin,
  disciplines,
  onQuickCreateDiscipline,
  onSuccess,
  onError,
}: WeeklyCalendarPlannerProps) {
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [mobileDayIdx, setMobileDayIdx] = useState<number>(() => {
    const dow = new Date().getDay();
    return dow === 0 ? 6 : dow - 1;
  });
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedSession, setDraggedSession] = useState<SessionDTO | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Modal: Crear sesión en celda vacía
  const [createModal, setCreateModal] = useState<{ date: string; time: string } | null>(null);
  const [newDisciplineId, setNewDisciplineId] = useState("");
  const [newZone, setNewZone] = useState("Turf B");
  const [newCap, setNewCap] = useState(16);
  const [repeatWeeks, setRepeatWeeks] = useState(1);

  // Modal: Clonar semana
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloneWeeks, setCloneWeeks] = useState(4);

  // Modal: Editar / Check-In de sesión existente
  const [activeSession, setActiveSession] = useState<SessionDTO | null>(null);
  const [modalTab, setModalTab] = useState<"edit" | "roster">("edit");
  const [editDisciplineId, setEditDisciplineId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("19:00");
  const [editZone, setEditZone] = useState("");
  const [editCap, setEditCap] = useState(16);
  const [editScope, setEditScope] = useState<"SINGLE" | "FOLLOWING">("SINGLE");
  const [roster, setRoster] = useState<RosterItemDTO[]>([]);
  const [qrInput, setQrInput] = useState("");

  const todayIso = toIsoDate(new Date());
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const activeDisciplines = useMemo(
    () => disciplines.filter((d) => d.active !== false),
    [disciplines]
  );

  useEffect(() => {
    if (activeDisciplines.length > 0 && !newDisciplineId) {
      setNewDisciplineId(activeDisciplines[0].id);
    }
  }, [activeDisciplines, newDisciplineId]);

  const loadWeek = useCallback(async () => {
    setLoading(true);
    try {
      const from = toIsoDate(weekStart);
      const to = toIsoDate(addDays(weekStart, 6));
      const list = await apiFetch<SessionDTO[]>(
        `/api/public/classes/sessions?from=${from}&to=${to}`
      );
      setSessions(list);
    } catch (e) {
      onError(e instanceof Error ? e.message : "No se pudo cargar el calendario.");
    } finally {
      setLoading(false);
    }
  }, [weekStart, onError]);

  useEffect(() => {
    loadWeek();
  }, [loadWeek]);

  const sessionsByCell = useMemo(() => {
    const map = new Map<string, SessionDTO[]>();
    for (const s of sessions) {
      const hour = getSessionHour(s.startAt);
      const key = `${s.sessionDate}|${hour}`;
      const arr = map.get(key) ?? [];
      arr.push(s);
      map.set(key, arr);
    }
    return map;
  }, [sessions]);

  async function openSessionModal(s: SessionDTO) {
    setActiveSession(s);
    setModalTab("edit");
    setEditDisciplineId(s.disciplineId);
    setEditDate(s.sessionDate);
    setEditTime(getSessionTimeHHMM(s.startAt));
    setEditZone(s.zone);
    setEditCap(s.maxCapacity);
    setEditScope("SINGLE");
    setQrInput("");
    try {
      const list = await apiFetch<RosterItemDTO[]>(
        `/api/admin/classes/sessions/${s.id}/roster`,
        { token }
      );
      setRoster(list);
    } catch {
      setRoster([]);
    }
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!createModal || !newDisciplineId) {
      onError("Selecciona una disciplina para agendar.");
      return;
    }
    try {
      const created = await apiFetch<SessionDTO[]>("/api/admin/classes/sessions/batch", {
        method: "POST",
        token,
        body: JSON.stringify({
          disciplineId: newDisciplineId,
          sessionDate: createModal.date,
          startTime: `${createModal.time}:00`,
          durationMinutes: 50,
          zone: newZone.trim() || "Turf B",
          maxCapacity: Number(newCap),
          repeatWeeks: Number(repeatWeeks),
        }),
      });
      setCreateModal(null);
      onSuccess(
        created.length > 1
          ? `Se agendaron ${created.length} sesiones recurrentes.`
          : "Sesión agendada en el calendario."
      );
      await loadWeek();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo agendar la sesión.");
    }
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeSession) return;
    try {
      await apiFetch<SessionDTO>(`/api/admin/classes/sessions/${activeSession.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          disciplineId: editDisciplineId,
          sessionDate: editDate,
          startTime: `${editTime}:00`,
          zone: editZone,
          maxCapacity: Number(editCap),
          scope: editScope,
        }),
      });
      setActiveSession(null);
      onSuccess(
        editScope === "FOLLOWING"
          ? "Serie actualizada hacia adelante."
          : "Sesión actualizada correctamente."
      );
      await loadWeek();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo actualizar la sesión.");
    }
  }

  async function handleCancelSession() {
    if (!activeSession) return;
    try {
      await apiFetch<void>(
        `/api/admin/classes/sessions/${activeSession.id}/cancel?scope=${editScope}`,
        { method: "PATCH", token }
      );
      setActiveSession(null);
      onSuccess(
        editScope === "FOLLOWING"
          ? "Serie cancelada hacia adelante."
          : "Sesión cancelada."
      );
      await loadWeek();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo cancelar la sesión.");
    }
  }

  async function handleDropOnCell(targetDate: string, targetHour: number) {
    setDragOverKey(null);
    if (!draggedSession) return;
    const targetTime = `${String(targetHour).padStart(2, "0")}:00`;
    if (
      draggedSession.sessionDate === targetDate &&
      getSessionHour(draggedSession.startAt) === targetHour
    ) {
      setDraggedSession(null);
      return;
    }
    try {
      await apiFetch<SessionDTO>(`/api/admin/classes/sessions/${draggedSession.id}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          sessionDate: targetDate,
          startTime: `${targetTime}:00`,
          scope: "SINGLE",
        }),
      });
      onSuccess(`${draggedSession.disciplineName} movida a ${targetDate} · ${targetTime}.`);
      await loadWeek();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo mover la sesión.");
    } finally {
      setDraggedSession(null);
    }
  }

  async function handleCloneWeekSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<{ created: number }>("/api/admin/classes/sessions/clone-week", {
        method: "POST",
        token,
        body: JSON.stringify({
          sourceWeekStart: toIsoDate(weekStart),
          weeksAhead: Number(cloneWeeks),
        }),
      });
      setCloneModalOpen(false);
      onSuccess(`Semana replicada: se crearon ${res.created} sesiones en las próximas ${cloneWeeks} semanas.`);
      await loadWeek();
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo replicar la semana.");
    }
  }

  async function handleCheckIn(payload: { bookingId?: string; qrMemberCode?: string }) {
    if (!activeSession) return;
    try {
      const item = await apiFetch<RosterItemDTO>(
        `/api/admin/classes/sessions/${activeSession.id}/check-in`,
        { method: "POST", token, body: JSON.stringify(payload) }
      );
      onSuccess(`Asistencia confirmada para ${item.fullName}.`);
      setQrInput("");
      const list = await apiFetch<RosterItemDTO[]>(
        `/api/admin/classes/sessions/${activeSession.id}/roster`,
        { token }
      );
      setRoster(list);
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo registrar asistencia.");
    }
  }

  const weekLabel = `${weekDays[0]
    .toLocaleDateString("es-MX", { day: "2-digit", month: "short" })
    .toUpperCase()} — ${weekDays[6]
    .toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })
    .toUpperCase()}`;

  return (
    <div className="space-y-4">
      {/* BARRA DE CONTROL SEMANAL */}
      <Panel variant="surface" padded={false} className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            ‹ Anterior
          </Button>
          <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setWeekStart(getMonday(new Date()))}>
            Hoy
          </Button>
          <Button variant="outline" size="sm" className="min-h-[40px]" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            Siguiente ›
          </Button>
          <span className="font-mono text-xs sm:text-sm font-bold text-white px-2">
            {weekLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden xl:inline font-mono text-[11px] text-dome-muted mr-2">
            Clic en celda vacía para agendar · Arrastra para mover
          </span>
          {isAdmin && (
            <Button
              variant="turf"
              size="sm"
              className="min-h-[42px]"
              onClick={() => setCloneModalOpen(true)}
            >
              Replicar Esta Semana →
            </Button>
          )}
        </div>
      </Panel>

      {/* VISTA DESKTOP: CUADRÍCULA 7 DÍAS × HORAS (ESTILO GOOGLE CALENDAR / OUTLOOK) */}
      <div className="hidden md:block border border-dome-border bg-dome-bg overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Cabecera días */}
          <div className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] border-b border-dome-border bg-dome-surface sticky top-0 z-10">
            <div className="p-2.5 font-mono text-[10px] text-dome-muted uppercase flex items-center justify-center border-r border-dome-border">
              HORA
            </div>
            {weekDays.map((d, idx) => {
              const iso = toIsoDate(d);
              const isToday = iso === todayIso;
              return (
                <div
                  key={iso}
                  className={`p-2.5 text-center border-r last:border-r-0 border-dome-border ${
                    isToday ? "border-t-2 border-t-dome-ember bg-dome-bg" : ""
                  }`}
                >
                  <div className={`font-mono text-[10px] uppercase ${isToday ? "text-dome-ember font-bold" : "text-dome-muted"}`}>
                    {SHORT_DAYS[idx]}
                  </div>
                  <div className={`font-display text-xl leading-none mt-0.5 ${isToday ? "text-dome-ember" : "text-white"}`}>
                    {String(d.getDate()).padStart(2, "0")}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filas horarias */}
          {loading ? (
            <div className="p-8 font-mono text-xs text-dome-muted">Cargando calendario semanal...</div>
          ) : (
            <div className="divide-y divide-dome-border">
              {HOURS.map((hour) => {
                const hh = `${String(hour).padStart(2, "0")}:00`;
                return (
                  <div key={hour} className="grid grid-cols-[68px_repeat(7,minmax(0,1fr))] min-h-[64px]">
                    <div className="p-2 font-mono text-[11px] text-dome-muted text-right pr-3 border-r border-dome-border bg-dome-surface/50">
                      {hh}
                    </div>
                    {weekDays.map((d) => {
                      const iso = toIsoDate(d);
                      const cellKey = `${iso}|${hour}`;
                      const cellSessions = sessionsByCell.get(cellKey) ?? [];
                      const isOver = dragOverKey === cellKey;

                      return (
                        <div
                          key={cellKey}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOverKey(cellKey);
                          }}
                          onDragLeave={() => setDragOverKey(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropOnCell(iso, hour);
                          }}
                          onClick={() => {
                            if (cellSessions.length === 0) {
                              setCreateModal({ date: iso, time: hh });
                              setRepeatWeeks(1);
                            }
                          }}
                          className={`p-1 border-r last:border-r-0 border-dome-border space-y-1 transition-colors group relative ${
                            isOver
                              ? "bg-dome-ember/20"
                              : cellSessions.length === 0
                              ? "hover:bg-dome-surface/70 cursor-pointer"
                              : ""
                          }`}
                        >
                          {cellSessions.length === 0 && (
                            <span className="opacity-0 group-hover:opacity-100 absolute inset-0 flex items-center justify-center font-mono text-[10px] text-dome-muted pointer-events-none">
                              + {hh}
                            </span>
                          )}
                          {cellSessions.map((s) => {
                            const critical = s.spotsLeft > 0 && s.spotsLeft <= 3;
                            const full = s.spotsLeft === 0;
                            return (
                              <div
                                key={s.id}
                                draggable
                                onDragStart={() => setDraggedSession(s)}
                                onDragEnd={() => {
                                  setDraggedSession(null);
                                  setDragOverKey(null);
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openSessionModal(s);
                                }}
                                className={`p-1.5 border-l-2 bg-dome-surface hover:bg-dome-surface2 border border-dome-border cursor-pointer transition-colors ${
                                  full
                                    ? "border-l-[#71717A]"
                                    : critical
                                    ? "border-l-dome-ember"
                                    : "border-l-dome-turf"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                                  <span className="text-dome-muted">{getSessionTimeHHMM(s.startAt)}</span>
                                  <span className={full ? "text-[#71717A]" : critical ? "text-dome-ember font-bold" : "text-dome-turf font-bold"}>
                                    {s.bookedCount}/{s.maxCapacity}{s.seriesId ? " ↻" : ""}
                                  </span>
                                </div>
                                <div className="font-display text-xs text-white uppercase leading-tight truncate mt-0.5">
                                  {s.disciplineName}
                                </div>
                                <div className="font-mono text-[9px] text-dome-muted truncate">
                                  {s.zone}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* VISTA MÓVIL: TIRA DE 7 DÍAS + TIMELINE VERTICAL */}
      <div className="md:hidden space-y-3">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((d, idx) => {
            const iso = toIsoDate(d);
            const active = idx === mobileDayIdx;
            const count = sessions.filter((s) => s.sessionDate === iso).length;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setMobileDayIdx(idx)}
                className={`min-h-[54px] border flex flex-col items-center justify-center font-mono text-[10px] cursor-pointer ${
                  active
                    ? "border-dome-ember bg-dome-ember text-white font-bold"
                    : "border-dome-border bg-dome-surface text-dome-muted"
                }`}
              >
                <span>{SHORT_DAYS[idx]}</span>
                <span className="text-sm font-bold">{d.getDate()}</span>
                {count > 0 && (
                  <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${active ? "bg-white" : "bg-dome-turf"}`} />
                )}
              </button>
            );
          })}
        </div>

        <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
          {HOURS.map((hour) => {
            const iso = toIsoDate(weekDays[mobileDayIdx]);
            const hh = `${String(hour).padStart(2, "0")}:00`;
            const list = sessionsByCell.get(`${iso}|${hour}`) ?? [];
            return (
              <div key={hour} className="p-2.5 flex items-center gap-3">
                <span className="font-mono text-xs text-dome-muted w-12 shrink-0">{hh}</span>
                {list.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCreateModal({ date: iso, time: hh });
                      setRepeatWeeks(1);
                    }}
                    className="flex-1 min-h-[40px] border border-dashed border-dome-border text-left px-3 font-mono text-[11px] text-dome-muted"
                  >
                    + Agendar aquí
                  </button>
                ) : (
                  <div className="flex-1 space-y-1.5">
                    {list.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => openSessionModal(s)}
                        className="w-full p-2.5 bg-dome-surface border border-dome-border border-l-4 border-l-dome-ember text-left flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-display text-lg text-white uppercase leading-none">{s.disciplineName}</div>
                          <div className="font-mono text-[10px] text-dome-muted mt-0.5">{s.zone} {s.seriesId ? "· Serie ↻" : ""}</div>
                        </div>
                        <Badge variant={s.spotsLeft <= 3 ? "ember" : "turf"}>
                          {s.bookedCount}/{s.maxCapacity}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: AGENDAR EN CELDA VACÍA */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <Panel variant="surface" className="max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-dome-border pb-3">
              <div>
                <div className="font-mono text-[11px] text-dome-ember uppercase font-bold">
                  {createModal.date} · {createModal.time} HRS
                </div>
                <div className="font-display text-2xl text-white uppercase">Agendar Sesión</div>
              </div>
              <button type="button" onClick={() => setCreateModal(null)} className="font-mono text-xs text-dome-muted hover:text-white cursor-pointer">
                [CERRAR ✕]
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Disciplina</label>
                <CreatableSelect
                  options={activeDisciplines.map((d) => ({ id: d.id, label: d.name }))}
                  value={newDisciplineId}
                  onChange={setNewDisciplineId}
                  onCreate={isAdmin ? onQuickCreateDiscipline : undefined}
                  searchPlaceholder="Buscar o crear disciplina..."
                  createLabelPrefix="Crear disciplina"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Zona</label>
                  <input type="text" value={newZone} onChange={(e) => setNewZone(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Cupo Máx.</label>
                  <input type="number" min={1} max={60} value={newCap} onChange={(e) => setNewCap(Number(e.target.value))} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white font-mono" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase text-dome-muted">Repetición Semanal</label>
                <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                  {[
                    { v: 1, l: "Solo hoy" },
                    { v: 2, l: "2 sem" },
                    { v: 4, l: "4 sem" },
                    { v: 8, l: "8 sem" },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setRepeatWeeks(opt.v)}
                      className={`min-h-[40px] border cursor-pointer ${
                        repeatWeeks === opt.v
                          ? "border-dome-ember bg-dome-ember text-white font-bold"
                          : "border-dome-border bg-dome-bg text-dome-muted"
                      }`}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>

              <Button variant="ember" size="lg" fullWidth type="submit">
                {repeatWeeks > 1 ? `Agendar por ${repeatWeeks} Semanas →` : "Agendar Sesión →"}
              </Button>
            </form>
          </Panel>
        </div>
      )}

      {/* MODAL 2: EDITAR / MOVER / CHECK-IN DE SESIÓN */}
      {activeSession && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <Panel variant="surface" className="max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-dome-border pb-3">
              <div>
                <div className="font-mono text-[11px] text-dome-turf uppercase font-bold">
                  {activeSession.sessionDate} · {getSessionTimeHHMM(activeSession.startAt)} HRS · {activeSession.bookedCount}/{activeSession.maxCapacity}
                </div>
                <div className="font-display text-2xl text-white uppercase">{activeSession.disciplineName}</div>
              </div>
              <button type="button" onClick={() => setActiveSession(null)} className="font-mono text-xs text-dome-muted hover:text-white cursor-pointer">
                [CERRAR ✕]
              </button>
            </div>

            <div className="grid grid-cols-2 border border-dome-border font-mono text-xs uppercase">
              <button
                type="button"
                onClick={() => setModalTab("edit")}
                className={`min-h-[42px] cursor-pointer ${modalTab === "edit" ? "bg-dome-ember text-white font-bold" : "bg-dome-bg text-dome-muted"}`}
              >
                Editar / Cancelar
              </button>
              <button
                type="button"
                onClick={() => setModalTab("roster")}
                className={`min-h-[42px] cursor-pointer ${modalTab === "roster" ? "bg-dome-ember text-white font-bold" : "bg-dome-bg text-dome-muted"}`}
              >
                Inscritos &amp; Check-In ({roster.length})
              </button>
            </div>

            {modalTab === "edit" ? (
              <form onSubmit={handleEditSubmit} noValidate className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Disciplina</label>
                  <CreatableSelect
                    options={activeDisciplines.map((d) => ({ id: d.id, label: d.name }))}
                    value={editDisciplineId}
                    onChange={setEditDisciplineId}
                    onCreate={isAdmin ? onQuickCreateDiscipline : undefined}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Fecha</label>
                    <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Hora</label>
                    <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Zona</label>
                    <input type="text" value={editZone} onChange={(e) => setEditZone(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Cupo</label>
                    <input type="number" min={activeSession.bookedCount || 1} max={60} value={editCap} onChange={(e) => setEditCap(Number(e.target.value))} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white font-mono" />
                  </div>
                </div>

                {activeSession.seriesId && (
                  <div className="p-3 border border-dome-border bg-dome-bg space-y-2">
                    <div className="font-mono text-[11px] text-dome-muted uppercase">Esta clase es parte de una serie ↻ — Aplicar cambios a:</div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      <button type="button" onClick={() => setEditScope("SINGLE")} className={`min-h-[40px] border cursor-pointer ${editScope === "SINGLE" ? "border-dome-ember bg-dome-ember/20 text-white font-bold" : "border-dome-border text-dome-muted"}`}>
                        Solo esta fecha
                      </button>
                      <button type="button" onClick={() => setEditScope("FOLLOWING")} className={`min-h-[40px] border cursor-pointer ${editScope === "FOLLOWING" ? "border-dome-ember bg-dome-ember/20 text-white font-bold" : "border-dome-border text-dome-muted"}`}>
                        Esta y siguientes
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <Button variant="ember" fullWidth className="min-h-[44px]" type="submit">
                    Guardar Cambios
                  </Button>
                  <Button variant="outline" className="min-h-[44px] shrink-0" type="button" onClick={handleCancelSession}>
                    Cancelar Clase
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    placeholder="Escanea o pega código QR..."
                    className="flex-1 min-h-[42px] px-3 bg-dome-bg border border-dome-border text-xs font-mono text-white"
                  />
                  <Button variant="turf" size="sm" onClick={() => handleCheckIn({ qrMemberCode: qrInput })} disabled={!qrInput.trim()}>
                    Check-In QR
                  </Button>
                </div>

                <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
                  {roster.length === 0 ? (
                    <div className="p-4 font-mono text-xs text-dome-muted">Sin socios inscritos todavía.</div>
                  ) : (
                    roster.map((item) => (
                      <div key={item.bookingId} className="p-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-white">{item.fullName}</div>
                          <div className="font-mono text-[11px] text-dome-muted">{item.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={item.status === "CHECKED_IN" ? "turf" : item.status === "WAITLIST" ? "ember" : "steel"}>
                            {item.status === "WAITLIST" ? `ESPERA #${item.waitlistPosition}` : item.status}
                          </Badge>
                          {item.status === "CONFIRMED" && (
                            <Button variant="turf" size="sm" onClick={() => handleCheckIn({ bookingId: item.bookingId })}>
                              Asistencia
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* MODAL 3: REPLICAR SEMANA */}
      {cloneModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <Panel variant="surface" className="max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-dome-border pb-3">
              <div className="font-display text-2xl text-white uppercase">Replicar Semana</div>
              <button type="button" onClick={() => setCloneModalOpen(false)} className="font-mono text-xs text-dome-muted hover:text-white cursor-pointer">
                [CERRAR ✕]
              </button>
            </div>
            <p className="text-xs text-dome-muted leading-relaxed">
              Copia todas las sesiones de la semana <strong className="text-white">{weekLabel}</strong> hacia las siguientes semanas (omitiendo duplicados automáticamente).
            </p>
            <form onSubmit={handleCloneWeekSubmit} className="space-y-4">
              <div className="grid grid-cols-4 gap-2 font-mono text-xs">
                {[1, 2, 4, 8].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setCloneWeeks(w)}
                    className={`min-h-[44px] border cursor-pointer ${
                      cloneWeeks === w
                        ? "border-dome-turf bg-dome-turf/20 text-dome-turf font-bold"
                        : "border-dome-border bg-dome-bg text-dome-muted"
                    }`}
                  >
                    +{w} sem
                  </button>
                ))}
              </div>
              <Button variant="turf" size="lg" fullWidth type="submit">
                Replicar a Próximas {cloneWeeks} Semanas →
              </Button>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
}
