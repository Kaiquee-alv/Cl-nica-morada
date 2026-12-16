import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  CreditCard,
  Menu,
  X,
  Heart,
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/patients", label: "Pacientes", icon: Users },
  { path: "/appointments", label: "Agendamentos", icon: Calendar },
  { path: "/records", label: "Prontuários", icon: FileText },
  { path: "/payments", label: "Financeiro", icon: CreditCard },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[17rem] flex flex-col text-white border-r border-white/10 transition-transform duration-300 ease-out shadow-2xl shadow-emerald-950/15 md:shadow-none",
          "bg-[linear-gradient(180deg,#123d39_0%,#102f32_55%,#10272e_100%)]",
          "md:relative md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-6 border-b border-white/10">
          <div className="w-10 h-10 rounded-2xl bg-emerald-300/15 ring-1 ring-emerald-200/20 flex items-center justify-center shadow-inner">
            <Heart className="w-[18px] h-[18px] text-emerald-200" />
          </div>
          <div>
            <p className="text-[15px] tracking-tight font-semibold text-white">PsiClínica</p>
            <p className="text-[11px] tracking-wide text-emerald-100/60">GESTÃO DO CONSULTÓRIO</p>
          </div>
        </div>

        {/* Nav */}
        <div className="px-5 pt-6 pb-2 text-[10px] font-semibold tracking-[0.18em] text-emerald-100/45">MENU PRINCIPAL</div>
        <nav aria-label="Navegação principal" className="flex-1 px-3 pb-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon }) => {
            const isActive = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group flex items-center gap-3 px-3.5 py-3 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer",
                  isActive
                    ? "bg-emerald-200 text-emerald-950 shadow-lg shadow-black/10"
                    : "text-emerald-50/70 hover:bg-white/[0.08] hover:text-white"
                )}
                data-testid={`nav-${path.replace("/", "") || "dashboard"}`}
              >
                <Icon className={cn("w-[17px] h-[17px] shrink-0 transition-colors", isActive ? "text-emerald-900" : "text-emerald-100/55 group-hover:text-emerald-100")} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-300/60 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
            </span>
            <p className="text-[11px] text-emerald-50/65">Espaço de trabalho privado</p>
          </div>
          <p className="mt-2 pl-[18px] text-[10px] text-emerald-50/35">PsiClínica · versão 1.0</p>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-xl border-b border-border/70 shadow-sm">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            className="p-2.5 rounded-xl text-foreground hover:bg-accent transition-colors"
            data-testid="button-mobile-menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center"><Heart className="w-4 h-4 text-primary" /></span>
            <span className="text-sm font-semibold tracking-tight">PsiClínica</span>
          </div>
          <div className="w-9" />
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto scroll-smooth">
          {children}
        </main>
      </div>
    </div>
  );
}
