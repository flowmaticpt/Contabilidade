"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Camera, FileText, Calendar, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/dashboard", label: "Início", icon: LayoutDashboard },
  { href: "/faturacao", label: "Faturas", icon: FileText },
  { href: "/despesas/captura", label: "Capturar", icon: Camera, primary: true },
  { href: "/calendario", label: "Fiscal", icon: Calendar },
  { href: "/despesas", label: "Despesas", icon: MoreHorizontal },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-zinc-200 safe-area-pb">
      <div className="flex items-center justify-around px-2 py-1">
        {tabs.map(({ href, label, icon: Icon, primary }) => {
          const active = pathname === href || (pathname.startsWith(href + "/") && href !== "/despesas/captura");
          if (primary) {
            return (
              <Link key={href} href={href} className="flex flex-col items-center px-3 -mt-5">
                <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <span className="text-[10px] text-blue-600 font-medium mt-1">{label}</span>
              </Link>
            );
          }
          return (
            <Link key={href} href={href} className="flex flex-col items-center gap-0.5 px-3 py-2 min-w-[60px]">
              <Icon className={cn("w-5 h-5", active ? "text-blue-600" : "text-zinc-400")} />
              <span className={cn("text-[10px]", active ? "text-blue-600 font-medium" : "text-zinc-400")}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
