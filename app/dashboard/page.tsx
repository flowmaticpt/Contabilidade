"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO, isBefore, addDays } from "date-fns";
import { pt } from "date-fns/locale";
import {
  TrendingUp, TrendingDown, AlertTriangle, Camera, FileText,
  Clock, ChevronRight, CheckCircle2, Sparkles, ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const TIPO_CORES: Record<string, string> = {
  COMUNICACAO_AT: "bg-blue-100 text-blue-700",
  DMR: "bg-purple-100 text-purple-700",
  IVA_MENSAL: "bg-amber-100 text-amber-700",
  MODELO22: "bg-red-100 text-red-700",
  IES: "bg-red-100 text-red-700",
  PAG_CONTA_IRC: "bg-orange-100 text-orange-700",
  RETENCOES_IRS: "bg-pink-100 text-pink-700",
};

const TIPO_LABELS: Record<string, string> = {
  COMUNICACAO_AT: "Comunicação AT",
  DMR: "DMR / Segurança Social",
  IVA_MENSAL: "Declaração IVA",
  MODELO22: "Modelo 22",
  IES: "IES",
  PAG_CONTA_IRC: "Pagamento IRC",
  RETENCOES_IRS: "Retenções IRS",
};

interface DashData {
  receitas: number;
  despesas: number;
  resultado: number;
  faturasEmAtraso: number;
  obrigacoesPendentes: number;
  ultimasFaturas: Array<{ id: string; numero: string; total: number; data: string; estado: string; cliente: { nome: string } | null }>;
  proximasObrigacoes: Array<{ id: string; tipo: string; descricao: string; prazo: string }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashData | null>(null);
  const [empresa, setEmpresa] = useState<{ nome: string } | null>(null);
  const now = new Date();
  const hora = now.getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const mesAno = format(now, "MMMM yyyy", { locale: pt });

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then((r) => r.json()),
      fetch("/api/empresa").then((r) => r.json()),
      fetch("/api/obrigacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) }),
    ]).then(([d, e]) => {
      setData(d);
      setEmpresa(e);
    });
  }, []);

  if (!data) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-8 bg-zinc-200 rounded-xl w-48" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-zinc-200 rounded-2xl" />)}
        </div>
        <div className="h-48 bg-zinc-200 rounded-2xl" />
      </div>
    );
  }

  const obrigacoesUrgentes = data.proximasObrigacoes.filter((o) =>
    isBefore(parseISO(o.prazo), addDays(now, 7))
  );

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-8 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-zinc-500 text-sm">{saudacao} 👋</p>
          <h1 className="text-2xl font-bold text-zinc-900 capitalize">{mesAno}</h1>
          {empresa?.nome && <p className="text-sm text-zinc-400 mt-0.5">{empresa.nome}</p>}
        </div>
        <Link href="/despesas/captura">
          <Button size="sm" className="rounded-xl shadow-sm">
            <Camera className="w-4 h-4 mr-1.5" />
            Capturar
          </Button>
        </Link>
      </div>

      {/* Alert urgente */}
      {obrigacoesUrgentes.length > 0 && (
        <Link href="/calendario">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-red-800 text-sm">
                {obrigacoesUrgentes.length} obrigação{obrigacoesUrgentes.length > 1 ? "ões" : ""} esta semana
              </p>
              <p className="text-red-600 text-xs mt-0.5 truncate">
                {obrigacoesUrgentes[0].descricao}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-red-400 shrink-0" />
          </div>
        </Link>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Receitas</span>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">{eur(data.receitas)}</p>
          <p className="text-xs text-zinc-400 mt-1">este mês</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Despesas</span>
            <TrendingDown className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-zinc-900">{eur(data.despesas)}</p>
          <p className="text-xs text-zinc-400 mt-1">este mês</p>
        </div>

        <div className={`col-span-2 rounded-2xl p-4 border shadow-sm ${data.resultado >= 0 ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Resultado do mês</p>
              <p className={`text-3xl font-bold mt-1 ${data.resultado >= 0 ? "text-green-700" : "text-red-700"}`}>
                {eur(data.resultado)}
              </p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${data.resultado >= 0 ? "bg-green-100" : "bg-red-100"}`}>
              {data.resultado >= 0
                ? <TrendingUp className="w-6 h-6 text-green-600" />
                : <TrendingDown className="w-6 h-6 text-red-600" />
              }
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { href: "/despesas/captura", icon: Camera, label: "Nova Despesa", color: "bg-blue-600 text-white" },
          { href: "/faturacao/nova", icon: FileText, label: "Nova Fatura", color: "bg-zinc-900 text-white" },
          { href: "/calendario", icon: Clock, label: "Calendário", color: "bg-amber-500 text-white" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}>
            <div className={`${color} rounded-2xl p-4 flex flex-col items-center gap-2 shadow-sm hover:opacity-90 transition-opacity`}>
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium text-center leading-tight">{label}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Próximas obrigações */}
      {data.proximasObrigacoes.length > 0 && (
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900 text-sm">Próximas Obrigações</h2>
            <Link href="/calendario" className="text-xs text-blue-600 flex items-center gap-1">
              Ver todas <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {data.proximasObrigacoes.slice(0, 4).map((ob) => {
              const prazo = parseISO(ob.prazo);
              const urgente = isBefore(prazo, addDays(now, 7));
              return (
                <div key={ob.id} className="px-4 py-3 flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${TIPO_CORES[ob.tipo] ?? "bg-zinc-100 text-zinc-700"}`}>
                    {TIPO_LABELS[ob.tipo] ?? ob.tipo}
                  </span>
                  <p className="text-sm text-zinc-700 flex-1 truncate">{ob.descricao}</p>
                  <p className={`text-xs font-medium shrink-0 ${urgente ? "text-red-600" : "text-zinc-500"}`}>
                    {format(prazo, "d MMM", { locale: pt })}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Últimas faturas */}
      <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="font-semibold text-zinc-900 text-sm">Últimas Faturas</h2>
          <Link href="/faturacao" className="text-xs text-blue-600 flex items-center gap-1">
            Ver todas <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
        {data.ultimasFaturas.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <FileText className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <p className="text-sm text-zinc-400">Nenhuma fatura ainda</p>
            <Link href="/faturacao/nova">
              <Button size="sm" variant="outline" className="mt-3 rounded-xl">Criar primeira fatura</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {data.ultimasFaturas.map((f) => (
              <div key={f.id} className="px-4 py-3 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-800 font-mono">{f.numero}</p>
                  <p className="text-xs text-zinc-500 truncate">{f.cliente?.nome ?? "Consumidor Final"}</p>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <p className="text-sm font-semibold text-zinc-900">{eur(f.total)}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${f.estado === "PAGA" ? "bg-green-100 text-green-700" : "bg-zinc-100 text-zinc-600"}`}>
                    {f.estado}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Capturar CTA */}
      <Link href="/despesas/captura">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-5 flex items-center gap-4 shadow-lg shadow-blue-100">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-white">Capturar despesa com AI</p>
            <p className="text-blue-200 text-sm mt-0.5">Tira uma foto e o resto é automático</p>
          </div>
          <Camera className="w-5 h-5 text-white/70" />
        </div>
      </Link>
    </div>
  );
}
