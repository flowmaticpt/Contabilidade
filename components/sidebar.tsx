"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  Calculator,
  Users,
  BookOpen,
  BarChart3,
  Calendar,
  Building2,
  ChevronRight,
  Camera,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/faturacao", label: "Faturação", icon: FileText },
  { href: "/despesas/captura", label: "Capturar Despesa", icon: Camera },
  { href: "/despesas", label: "Despesas", icon: ShoppingCart },
  { href: "/iva", label: "IVA", icon: Calculator },
  { href: "/salarios", label: "Salários", icon: Users },
  { href: "/contabilidade", label: "Contabilidade", icon: BookOpen },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/calendario", label: "Calendário Fiscal", icon: Calendar },
  { href: "/empresa", label: "Empresa", icon: Building2 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-zinc-200 bg-white flex flex-col">
      <div className="px-4 py-5 border-b border-zinc-200">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
            <span className="text-white text-xs font-bold">F</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">Flowmatica</p>
            <p className="text-xs text-zinc-500">Contabilidade</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors group",
                active
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              )}
            >
              <Icon className={cn("w-4 h-4 shrink-0", active ? "text-blue-600" : "text-zinc-400 group-hover:text-zinc-600")} />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3 text-blue-400" />}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-zinc-200">
        <p className="text-xs text-zinc-400">2026 · Flowmatica Lda</p>
      </div>
    </aside>
  );
}
