"use client";

import {
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  FileText,
  FolderOpen,
  Layers,
  LayoutDashboard,
  ListTree,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/ui/Logo";

interface AdminShellProps {
  user: {
    name: string;
    email: string;
    role: string;
  };
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/courses", label: "Capacitaciones", icon: BookOpen },
  { href: "/admin/levels", label: "Niveles", icon: Layers },
  { href: "/admin/topics", label: "Temas", icon: ListTree },
  { href: "/admin/lessons", label: "Lecciones", icon: FileText },
  { href: "/admin/resources", label: "Recursos", icon: FolderOpen },
  { href: "/admin/tools", label: "Herramientas", icon: Wrench },
  { href: "/admin/evaluations", label: "Evaluaciones", icon: ClipboardCheck },
  { href: "/admin/participants", label: "Participantes", icon: Users },
  { href: "/admin/settings", label: "Configuración", icon: Settings },
];

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const renderSidebar = (isCompact: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#0F172A] px-3 py-6 text-slate-300">
      <div>
        <div
          className={`mb-8 flex items-center ${
            isCompact ? "justify-center px-0" : "justify-between px-2"
          }`}
        >
          {!isCompact && (
            <Logo href="/admin/dashboard" subtitle="Administración" dark />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={isCompact ? "Expandir menú" : "Colapsar menú"}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:inline-flex"
          >
            {isCompact ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCompact ? item.label : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  isCompact ? "justify-center px-2" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-4">
        <Link
          href="/"
          target="_blank"
          title={isCompact ? "Ver portal público" : undefined}
          className={`flex items-center rounded-xl py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white ${
            isCompact ? "justify-center px-2" : "justify-between px-3"
          }`}
        >
          {!isCompact && <span>Ver portal público</span>}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title={isCompact ? "Cerrar sesión" : undefined}
          className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-950/50 hover:text-red-200 ${
            isCompact ? "justify-center px-2" : "gap-3 px-3"
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCompact && (
            <span>{loggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebar(false)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-[#64748B]">
              Panel de Gestión Institucional
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-[#0F172A]">{user.name}</p>
              <p className="text-xs text-[#64748B]">{user.email}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF6FF] text-sm font-bold text-[#2563EB] ring-1 ring-[#BAE6FD]">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
