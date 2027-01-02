"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  type DisciplineDTO,
  type RosterItemDTO,
  type SessionDTO,
  type TemplateDTO,
} from "@/lib/api";
import { Badge, Button, CreatableSelect, Panel, SectionHeader, Toast } from "@/components/ui";

const DAYS = [
  { v: 1, label: "Lunes" },
  { v: 2, label: "Martes" },
  { v: 3, label: "Miércoles" },
  { v: 4, label: "Jueves" },
  { v: 5, label: "Viernes" },
  { v: 6, label: "Sábado" },
  { v: 7, label: "Domingo" },
];

export default function AdminClasesPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [tab, setTab] = useState<"sessions" | "templates" | "disciplines">("sessions");

  const [disciplines, setDisciplines] = useState<DisciplineDTO[]>([]);
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [templates, setTemplates] = useState<TemplateDTO[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [roster, setRoster] = useState<RosterItemDTO[]>([]);
  const [qrInput, setQrInput] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Form sesión puntual
  const [disciplineId, setDisciplineId] = useState("");
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("19:00");
  const [zone, setZone] = useState("Turf B");
  const [maxCapacity, setMaxCapacity] = useState(16);

  // Form horario fijo (template)
  const [tplDay, setTplDay] = useState(1);
  const [tplTime, setTplTime] = useState("19:00");
  const [tplZone, setTplZone] = useState("Turf B");
  const [tplCap, setTplCap] = useState(16);

  // Form disciplina nueva
  const [discName, setDiscName] = useState("");
  const [discSlug, setDiscSlug] = useState("");
  const [discDesc, setDiscDesc] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const isStaff = user?.roles.includes("ADMIN") || user?.roles.includes("COACH");
  const isAdmin = user?.roles.includes("ADMIN");

  const loadBase = useCallback(async () => {
    if (!token) return;
    const [dList, sList, tList] = await Promise.all([
      apiFetch<DisciplineDTO[]>("/api/admin/classes/disciplines", { token }),
      apiFetch<SessionDTO[]>("/api/public/classes/sessions"),
      apiFetch<TemplateDTO[]>("/api/admin/classes/templates", { token }),
    ]);
    setDisciplines(dList);
    setSessions(sList);
    setTemplates(tList);
    if (dList.length > 0 && !disciplineId) setDisciplineId(dList[0].id);
    if (sList.length > 0 && !selectedSessionId) setSelectedSessionId(sList[0].id);
  }, [token, disciplineId, selectedSessionId]);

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
    } else if (user && isStaff && token) {
      loadBase().catch((e) => setErr(e.message));
    }
  }, [loading, user, isStaff, token, router, loadBase]);

  useEffect(() => {
    if (selectedSessionId && token && isStaff) {
      loadRoster(selectedSessionId).catch(() => setRoster([]));
    }
  }, [selectedSessionId, token, isStaff, loadRoster]);

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!disciplineId || !sessionDate || !startTime || !zone.trim() || Number(maxCapacity) < 1) {
      setErr("Completa disciplina, fecha, hora, zona y cupo válido.");
      return;
    }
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
      setMsg("Sesión publicada en la parrilla.");
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al crear sesión.");
    }
  }

  async function handleCancelSelectedSession() {
    if (!token || !selectedSessionId) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch<void>(`/api/admin/classes/sessions/${selectedSessionId}/cancel`, {
        method: "PATCH",
        token,
      });
      setMsg("Sesión cancelada. Reservas canceladas y clases muestra devueltas.");
      setSelectedSessionId("");
      setRoster([]);
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al cancelar sesión.");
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

  async function handleCreateTemplate(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!disciplineId || !tplTime || !tplZone.trim() || Number(tplCap) < 1) {
      setErr("Completa disciplina, día, hora, zona y cupo válido.");
      return;
    }
    setMsg(null);
    setErr(null);
    try {
      await apiFetch<TemplateDTO>("/api/admin/classes/templates", {
        method: "POST",
        token,
        body: JSON.stringify({
          disciplineId,
          dayOfWeek: Number(tplDay),
          startTime: tplTime.length === 5 ? `${tplTime}:00` : tplTime,
          durationMinutes: 50,
          zone: tplZone,
          defaultCapacity: Number(tplCap),
        }),
      });
      setMsg("Horario fijo semanal agregado.");
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al crear horario fijo.");
    }
  }

  async function handleDeleteTemplate(id: string) {
    if (!token) return;
    await apiFetch<void>(`/api/admin/classes/templates/${id}`, { method: "DELETE", token });
    setMsg("Horario fijo desactivado.");
    await loadBase();
  }

  async function handleGenerate14Days() {
    if (!token) return;
    setMsg(null);
    setErr(null);
    try {
      const res = await apiFetch<{ created: number }>(
        "/api/admin/classes/templates/generate?days=14",
        { method: "POST", token }
      );
      setMsg(`Generador ejecutado: se crearon ${res.created} sesiones nuevas para los próximos 14 días.`);
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error generando sesiones.");
    }
  }

  async function handleQuickCreateDiscipline(name: string) {
    if (!token || !isAdmin) return null;
    setErr(null);
    try {
      const slug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const created = await apiFetch<DisciplineDTO>("/api/admin/classes/disciplines", {
        method: "POST",
        token,
        body: JSON.stringify({
          slug,
          name: name.trim().toUpperCase(),
          description: "",
        }),
      });
      setDisciplines((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setMsg(`Disciplina "${created.name}" creada y seleccionada.`);
      return { id: created.id, label: created.name };
    } catch (e) {
      setErr(e instanceof Error ? e.message : "No se pudo crear la disciplina.");
      return null;
    }
  }

  async function handleCreateDiscipline(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (!discName.trim()) {
      setFormErrors({ discName: "Escribe el nombre de la disciplina." });
      return;
    }
    setFormErrors({});
    setMsg(null);
    setErr(null);
    try {
      const slug = (discSlug || discName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await apiFetch<DisciplineDTO>("/api/admin/classes/disciplines", {
        method: "POST",
        token,
        body: JSON.stringify({
          slug,
          name: discName.toUpperCase(),
          description: discDesc,
        }),
      });
      setDiscName("");
      setDiscSlug("");
      setDiscDesc("");
      setMsg("Disciplina creada correctamente.");
      await loadBase();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error al crear disciplina.");
    }
  }

  async function handleToggleDiscipline(id: string) {
    if (!token) return;
    await apiFetch<DisciplineDTO>(`/api/admin/classes/disciplines/${id}/toggle`, {
      method: "PATCH",
      token,
    });
    await loadBase();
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
        title="Gestión de Clases & Check-In"
        subtitle="Control total de sesiones, horarios recurrentes semanales, disciplinas y pase de lista por QR."
        accent="turf"
        actions={
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            {(
              [
                ["sessions", "Sesiones & Check-In"],
                ["templates", "Horarios Fijos"],
                ["disciplines", "Disciplinas"],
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

      {tab === "sessions" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Panel variant="surface" className="lg:col-span-5 space-y-4">
            <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
              Programar Sesión Puntual
            </div>
            <form onSubmit={handleCreateSession} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label className="block font-mono text-xs uppercase text-dome-muted">Disciplina</label>
                <CreatableSelect
                  options={disciplines
                    .filter((d) => d.active !== false)
                    .map((d) => ({ id: d.id, label: d.name }))}
                  value={disciplineId}
                  onChange={setDisciplineId}
                  onCreate={isAdmin ? handleQuickCreateDiscipline : undefined}
                  placeholder="Selecciona una disciplina"
                  searchPlaceholder="Buscar o crear disciplina..."
                  createLabelPrefix="Crear disciplina"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Fecha</label>
                  <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Hora</label>
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Zona</label>
                  <input type="text" value={zone} onChange={(e) => setZone(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Cupo Máx.</label>
                  <input type="number" min={1} max={60} value={maxCapacity} onChange={(e) => setMaxCapacity(Number(e.target.value))} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
              </div>
              <Button variant="ember" size="lg" fullWidth type="submit">Publicar Sesión →</Button>
            </form>
          </Panel>

          <Panel variant="surface" className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-dome-border pb-4">
              <div className="flex-1 space-y-1.5">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Sesión Seleccionada
                </label>
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-xs sm:text-sm text-white font-mono"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sessionDate} · {new Date(s.startAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })} · {s.disciplineName} ({s.bookedCount}/{s.maxCapacity})
                    </option>
                  ))}
                </select>
              </div>
              {selectedSessionId && (
                <Button variant="outline" size="sm" className="min-h-[44px] shrink-0" onClick={handleCancelSelectedSession}>
                  Cancelar Sesión
                </Button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Escanea o pega código QR del socio..."
                className="flex-1 min-h-[44px] px-3 bg-dome-bg border border-dome-border text-xs font-mono text-white"
              />
              <Button variant="turf" className="min-h-[44px]" onClick={() => handleCheckIn({ qrMemberCode: qrInput })} disabled={!qrInput.trim()}>
                Check-In QR
              </Button>
            </div>

            <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
              {roster.length === 0 ? (
                <div className="p-4 font-mono text-xs text-dome-muted">Sin socios inscritos todavía en esta sesión.</div>
              ) : (
                roster.map((item) => (
                  <div key={item.bookingId} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-white">{item.fullName}</div>
                      <div className="font-mono text-[11px] text-dome-muted">{item.email} · QR: {item.qrMemberCode.slice(0, 10)}...</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.status === "CHECKED_IN" ? "turf" : item.status === "WAITLIST" ? "ember" : "steel"}>
                        {item.status === "WAITLIST" ? `ESPERA #${item.waitlistPosition}` : item.status}
                      </Badge>
                      {item.status === "CONFIRMED" && (
                        <Button variant="turf" size="sm" className="min-h-[40px]" onClick={() => handleCheckIn({ bookingId: item.bookingId })}>
                          Asistencia
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Panel>
        </div>
      )}

      {tab === "templates" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isAdmin && (
            <Panel variant="surface" className="lg:col-span-5 space-y-4">
              <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
                Nuevo Horario Fijo Semanal
              </div>
              <form onSubmit={handleCreateTemplate} noValidate className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Disciplina</label>
                  <CreatableSelect
                    options={disciplines
                      .filter((d) => d.active !== false)
                      .map((d) => ({ id: d.id, label: d.name }))}
                    value={disciplineId}
                    onChange={setDisciplineId}
                    onCreate={isAdmin ? handleQuickCreateDiscipline : undefined}
                    placeholder="Selecciona una disciplina"
                    searchPlaceholder="Buscar o crear disciplina..."
                    createLabelPrefix="Crear disciplina"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Día</label>
                    <select value={tplDay} onChange={(e) => setTplDay(Number(e.target.value))} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white">
                      {DAYS.map((d) => (
                        <option key={d.v} value={d.v}>{d.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Hora</label>
                    <input type="time" value={tplTime} onChange={(e) => setTplTime(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Zona</label>
                    <input type="text" value={tplZone} onChange={(e) => setTplZone(e.target.value)} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-mono text-xs uppercase text-dome-muted">Cupo</label>
                    <input type="number" min={1} max={60} value={tplCap} onChange={(e) => setTplCap(Number(e.target.value))} className="w-full min-h-[44px] px-3 bg-dome-bg border border-dome-border text-sm text-white" />
                  </div>
                </div>
                <Button variant="ember" size="lg" fullWidth type="submit">Agregar Horario Fijo →</Button>
              </form>
            </Panel>
          )}

          <Panel variant="surface" className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dome-border pb-3">
              <div className="font-display text-2xl text-white uppercase">Plantilla Semanal ({templates.length})</div>
              {isAdmin && (
                <Button variant="turf" size="sm" className="min-h-[44px]" onClick={handleGenerate14Days}>
                  Generar Próximos 14 Días →
                </Button>
              )}
            </div>
            <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
              {templates.length === 0 ? (
                <div className="p-4 font-mono text-xs text-dome-muted">Sin horarios recurrentes configurados aún.</div>
              ) : (
                templates.map((t) => (
                  <div key={t.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-xs text-dome-ember font-bold uppercase">
                        {DAYS.find((d) => d.v === t.dayOfWeek)?.label} · {t.startTime.slice(0, 5)} HRS
                      </div>
                      <div className="font-display text-xl text-white uppercase">{t.disciplineName}</div>
                      <div className="font-mono text-[11px] text-dome-muted">{t.zone} · Cupo {t.defaultCapacity}</div>
                    </div>
                    {isAdmin && (
                      <Button variant="outline" size="sm" onClick={() => handleDeleteTemplate(t.id)}>
                        Quitar
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Panel>
        </div>
      )}

      {tab === "disciplines" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {isAdmin && (
            <Panel variant="surface" className="lg:col-span-5 space-y-4">
              <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
                Nueva Disciplina
              </div>
              <form onSubmit={handleCreateDiscipline} noValidate className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Nombre</label>
                  <input
                    type="text"
                    value={discName}
                    onChange={(e) => {
                      setDiscName(e.target.value);
                      setFormErrors((p) => ({ ...p, discName: "" }));
                    }}
                    placeholder="Ej. SPINNING INFIERNO"
                    className={`w-full min-h-[44px] px-3 bg-dome-bg border ${
                      formErrors.discName ? "border-dome-ember" : "border-dome-border"
                    } focus:border-dome-ember outline-none text-sm text-white`}
                  />
                  {formErrors.discName && (
                    <p className="font-mono text-[11px] text-dome-ember">{formErrors.discName}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block font-mono text-xs uppercase text-dome-muted">Descripción</label>
                  <textarea rows={2} value={discDesc} onChange={(e) => setDiscDesc(e.target.value)} className="w-full p-3 bg-dome-bg border border-dome-border text-sm text-white" />
                </div>
                <Button variant="ember" size="lg" fullWidth type="submit">Guardar Disciplina →</Button>
              </form>
            </Panel>
          )}

          <Panel variant="surface" className="lg:col-span-7 space-y-4">
            <div className="font-display text-2xl text-white uppercase border-b border-dome-border pb-2">
              Catálogo de Disciplinas ({disciplines.length})
            </div>
            <div className="border border-dome-border bg-dome-bg divide-y divide-dome-border">
              {disciplines.map((d) => (
                <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display text-xl text-white uppercase">{d.name}</div>
                    <div className="font-mono text-[11px] text-dome-muted">
                      {d.description || "Sin descripción"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {isAdmin ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={d.active !== false}
                        aria-label={`Activar o desactivar ${d.name}`}
                        onClick={() => handleToggleDiscipline(d.id)}
                        className="min-h-[44px] inline-flex items-center gap-2.5 cursor-pointer group"
                      >
                        <span
                          className={`font-mono text-[11px] uppercase font-bold ${
                            d.active !== false ? "text-dome-turf" : "text-dome-muted"
                          }`}
                        >
                          {d.active !== false ? "ACTIVA" : "INACTIVA"}
                        </span>
                        <span
                          className={`relative inline-flex h-6 w-12 items-center border transition-colors ${
                            d.active !== false
                              ? "border-dome-turf bg-dome-turf/25"
                              : "border-dome-border bg-dome-surface2"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transition-transform duration-150 ${
                              d.active !== false
                                ? "translate-x-6 bg-dome-turf"
                                : "translate-x-1 bg-dome-muted"
                            }`}
                          />
                        </span>
                      </button>
                    ) : (
                      <Badge variant={d.active !== false ? "turf" : "steel"}>
                        {d.active !== false ? "ACTIVA" : "INACTIVA"}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </section>
  );
}
