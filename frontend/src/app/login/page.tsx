"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button, Panel, SectionHeader } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedUser =
        mode === "login"
          ? await login(email, password)
          : await register({ fullName, email, phoneWhatsapp, password });

      if (loggedUser.roles.includes("ADMIN") || loggedUser.roles.includes("COACH")) {
        router.push("/admin/clases");
      } else {
        router.push("/app");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-md mx-auto px-4 py-12 sm:py-20 space-y-6">
      <SectionHeader
        eyebrow="Portal de Socios, Papás & Staff"
        title={mode === "login" ? "Acceso Infierno Dome" : "Crear Cuenta"}
        subtitle="Ingresa para reservar clases funcionales, ver tu pase QR o gestionar sesiones."
      />

      <div className="grid grid-cols-2 border border-dome-border font-mono text-xs uppercase">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className={`min-h-[44px] cursor-pointer ${
            mode === "login"
              ? "bg-dome-ember text-white font-bold"
              : "bg-dome-surface text-dome-muted hover:text-white"
          }`}
        >
          Iniciar Sesión
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError(null);
          }}
          className={`min-h-[44px] cursor-pointer ${
            mode === "register"
              ? "bg-dome-ember text-white font-bold"
              : "bg-dome-surface text-dome-muted hover:text-white"
          }`}
        >
          Registrarme
        </button>
      </div>

      <Panel variant="surface">
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full min-h-[44px] px-3.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-mono text-xs uppercase text-dome-muted">
                  WhatsApp (10 dígitos)
                </label>
                <input
                  type="tel"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="7221234567"
                  className="w-full min-h-[44px] px-3.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="block font-mono text-xs uppercase text-dome-muted">
              Correo Electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] px-3.5 bg-dome-bg border border-dome-border focus:border-dome-ember outline-none text-sm text-white"
            />
          </div>

          {error && (
            <div className="p-3 border border-dome-ember bg-dome-ember/15 font-mono text-xs text-dome-ember">
              {error}
            </div>
          )}

          <Button variant="ember" size="lg" fullWidth type="submit" disabled={submitting}>
            {submitting
              ? "Procesando..."
              : mode === "login"
              ? "Entrar al Domo →"
              : "Crear Mi Cuenta →"}
          </Button>
        </form>
      </Panel>

      <div className="border border-dome-border bg-dome-bg p-3.5 font-mono text-[11px] text-dome-muted space-y-1">
        <div className="text-white uppercase font-bold">Cuentas Dev (Seeder local):</div>
        <div>Socio: <span className="text-dome-steel">socio@infiernodome.com</span> / <span className="text-dome-steel">Infierno2026!</span></div>
        <div>Admin: <span className="text-dome-steel">admin@infiernodome.com</span> / <span className="text-dome-steel">Infierno2026!</span></div>
      </div>
    </section>
  );
}
