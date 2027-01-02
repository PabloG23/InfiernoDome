"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, type DisciplineDTO } from "@/lib/api";
import { Badge, Button, Panel, SectionHeader, Toast } from "@/components/ui";
import { WeeklyCalendarPlanner } from "@/components/admin/WeeklyCalendarPlanner";

export default function AdminClasesPage() {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [tab, setTab] = useState<"calendar" | "disciplines">("calendar");

  const [disciplines, setDisciplines] = useState<DisciplineDTO[]>([]);
  const [discName, setDiscName] = useState("");
  const [discDesc, setDiscDesc] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const isStaff = user?.roles.includes("ADMIN") || user?.roles.includes("COACH");
  const isAdmin = Boolean(user?.roles.includes("ADMIN"));

  const loadDisciplines = useCallback(async () => {
    if (!token) return;
    const list = await apiFetch<DisciplineDTO[]>("/api/admin/classes/disciplines", { token });
    setDisciplines(list);
  }, [token]);

  useEffect(() => {
    if (!loading && (!user || !isStaff)) {
      router.push("/login");
    } else if (user && isStaff && token) {
      loadDisciplines().catch((e) => setErr(e.message));
    }
  }, [loading, user, isStaff, token, router, loadDisciplines]);

  const handleQuickCreateDiscipline = useCallback(
    async (name: string) => {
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
    },
    [token, isAdmin]
  );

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
      const slug = discName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      await apiFetch<DisciplineDTO>("/api/admin/classes/disciplines", {
        method: "POST",
        token,
        body: JSON.stringify({
          slug,
          name: discName.trim().toUpperCase(),
          description: discDesc,
        }),
      });
      setDiscName("");
      setDiscDesc("");
      setMsg("Disciplina creada correctamente.");
      await loadDisciplines();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "No se pudo crear la disciplina.");
    }
  }

  async function handleToggleDiscipline(id: string) {
    if (!token) return;
    await apiFetch<DisciplineDTO>(`/api/admin/classes/disciplines/${id}/toggle`, {
      method: "PATCH",
      token,
    });
    await loadDisciplines();
  }

  if (loading || !user || !isStaff || !token) {
    return (
      <section className="max-w-6xl mx-auto px-4 py-16 font-mono text-xs text-dome-muted">
        Verificando permisos de Staff...
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
      <SectionHeader
        eyebrow="Staff Admin // Eje 01 Clases Funcionales"
        title="Planeador Semanal & Check-In"
        subtitle="Agenda visualmente por semana, arrastra para mover, replica semanas completas y gestiona asistencias."
        accent="turf"
        actions={
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              onClick={() => setTab("calendar")}
              className={`min-h-[44px] px-4 py-2 border font-mono text-xs uppercase cursor-pointer ${
                tab === "calendar"
                  ? "border-dome-ember bg-dome-ember text-white font-bold"
                  : "border-dome-border bg-dome-surface text-dome-muted hover:text-white"
              }`}
            >
              Calendario Semanal
            </button>
            <button
              type="button"
              onClick={() => setTab("disciplines")}
              className={`min-h-[44px] px-4 py-2 border font-mono text-xs uppercase cursor-pointer ${
                tab === "disciplines"
                  ? "border-dome-ember bg-dome-ember text-white font-bold"
                  : "border-dome-border bg-dome-surface text-dome-muted hover:text-white"
              }`}
            >
              Disciplinas ({disciplines.length})
            </button>
          </div>
        }
      />

      <Toast message={msg} variant="success" onClose={() => setMsg(null)} />
      <Toast message={err} variant="error" onClose={() => setErr(null)} />

      {tab === "calendar" && (
        <WeeklyCalendarPlanner
          token={token}
          isAdmin={isAdmin}
          disciplines={disciplines}
          onQuickCreateDiscipline={handleQuickCreateDiscipline}
          onSuccess={setMsg}
          onError={setErr}
        />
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
                  <textarea
                    rows={2}
                    value={discDesc}
                    onChange={(e) => setDiscDesc(e.target.value)}
                    className="w-full p-3 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
                  />
                </div>
                <Button variant="ember" size="lg" fullWidth type="submit">
                  Guardar Disciplina →
                </Button>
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
                        className="min-h-[44px] inline-flex items-center gap-2.5 cursor-pointer"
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
