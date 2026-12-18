"use client";

import { ArrowRight, IdCard, LogOut, UserCheck, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatRut, isValidRut } from "@/lib/rut";

interface ParticipantGateProps {
  participant: {
    id: string;
    rut: string;
    fullName: string;
  } | null;
  children: React.ReactNode;
}

export function ParticipantGate({
  participant,
  children,
}: ParticipantGateProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
  const [rut, setRut] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidRut(rut)) {
      setError("Ingresa un RUT chileno válido con formato 11.111.111-1.");
      return;
    }

    if (mode === "register" && fullName.trim().length < 3) {
      setError("Ingresa tu nombre completo (mínimo 3 caracteres).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/participants/enter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { mode: "login", rut }
            : { mode: "register", rut, fullName: fullName.trim() }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo registrar tu ingreso.");
        if (data.notFound) {
          setMode("register");
        }
        return;
      }
      router.refresh();
    } catch {
      setError("Error de conexión al registrar tu ingreso.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSwitchUser() {
    await fetch("/api/participants/enter", { method: "DELETE" });
    router.refresh();
  }

  if (!participant) {
    const isMemberLogin = mode === "login";

    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              {isMemberLogin ? (
                <IdCard className="h-5 w-5" />
              ) : (
                <UserPlus className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0F172A]">
                Identificación de Participante
              </h1>
              <p className="text-xs text-[#64748B]">
                {isMemberLogin
                  ? "Ingresa solo con tu RUT registrado."
                  : "Crea tu cuenta con tu RUT y nombre completo."}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="participant-rut"
                className="mb-1.5 block text-sm font-medium text-[#0F172A]"
              >
                RUT
              </label>
              <input
                id="participant-rut"
                type="text"
                required
                maxLength={12}
                placeholder="11.111.111-1"
                value={rut}
                onChange={(e) => setRut(formatRut(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
              />
              <p className="mt-1 text-[11px] text-[#64748B]">
                Formato automático: 11.111.111-1
              </p>
            </div>

            {!isMemberLogin && (
              <div>
                <label
                  htmlFor="participant-name"
                  className="mb-1.5 block text-sm font-medium text-[#0F172A]"
                >
                  Nombre completo
                </label>
                <input
                  id="participant-name"
                  type="text"
                  required
                  placeholder="Ej. María González"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {submitting
                ? "Verificando..."
                : isMemberLogin
                ? "Ingresar con mi RUT"
                : "Crear cuenta e ingresar"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode(isMemberLogin ? "register" : "login");
              }}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              {isMemberLogin
                ? "¿No tienes cuenta? Crear cuenta con RUT y nombre"
                : "¿Ya eres miembro? Ingresa solo con tu RUT"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-slate-200 bg-[#EFF6FF]/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[#0F172A]">
            <UserCheck className="h-4 w-4 text-[#2563EB]" />
            <span>
              Participante: <strong>{participant.fullName}</strong> (
              <span className="font-mono">{participant.rut}</span>)
            </span>
          </div>
          <button
            type="button"
            onClick={handleSwitchUser}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#64748B] hover:bg-white hover:text-[#0F172A]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cambiar
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}
