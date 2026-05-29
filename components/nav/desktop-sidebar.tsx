"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, FileText, ShoppingCart, Calculator,
  Users, BookOpen, BarChart3, Calendar, Building2, Camera, ChevronRight, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/despesas/captura", label: "Capturar Despesa", icon: Camera, highlight: true },
  { href: "/faturacao", label: "Faturação", icon: FileText },
  { href: "/despesas", label: "Despesas", icon: ShoppingCart },
  { href: "/iva", label: "IVA", icon: Calculator },
  { href: "/salarios", label: "Salários", icon: Users },
  { href: "/contabilidade", label: "Contabilidade", icon: BookOpen },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/calendario", label: "Calendário Fiscal", icon: Calendar },
  { href: "/automatizacao", label: "Automação Fiscal", icon: Zap },
  { href: "/empresa", label: "Empresa", icon: Building2 },
];

export function DesktopSidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-zinc-200 bg-white min-h-screen sticky top-0">
      <div className="px-4 py-5 border-b border-zinc-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm">
            <span className="text-white text-sm font-bold">F</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">Flowmatica</p>
            <p className="text-xs text-zinc-400">Contabilidade</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon, highlight }) => {
          const active = pathname === href || (href !== "/despesas/captura" && pathname.startsWith(href + "/") && href !== "/despesas");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all group",
                highlight && !active
                  ? "bg-blue-600 text-white hover:bg-blue-700 font-medium shadow-sm"
                  : active
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              )}
            >
              <Icon className={cn("w-4 h-4 shrink-0",
                highlight && !active ? "text-white" : active ? "text-blue-600" : "text-zinc-400 group-hover:text-zinc-600"
              )} />
              <span className="flex-1 truncate">{label}</span>
              {active && !highlight && <ChevronRight className="w-3 h-3 text-blue-400 shrink-0" />}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-zinc-100">
        <p className="text-xs text-zinc-400">© 2026 Flowmatica</p>
      </div>
    </aside>
  );
}
