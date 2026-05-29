"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart3, Download } from "lucide-react";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

interface MesData { mes: number; receitas: number; despesas: number; resultado: number }

export default function RelatoriosPage() {
  const anoAtual = new Date().getFullYear();
  const [ano, setAno] = useState(String(anoAtual));
  const [dados, setDados] = useState<MesData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/relatorios?ano=${ano}`).then((r) => r.json()).then((d) => {
      setDados(d);
      setLoading(false);
    });
  }, [ano]);

  const totalReceitas = dados.reduce((s, d) => s + d.receitas, 0);
  const totalDespesas = dados.reduce((s, d) => s + d.despesas, 0);
  const totalResultado = totalReceitas - totalDespesas;

  const max = Math.max(...dados.map((d) => Math.max(d.receitas, d.despesas)), 1);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Relatórios</h1>
          <p className="text-sm text-zinc-500 mt-1">Demonstração de Resultados</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={ano} onValueChange={(v) => v && setAno(v)}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[anoAtual - 1, anoAtual].map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Receitas</p>
            <p className="text-2xl font-bold text-green-700 mt-1">{eur(totalReceitas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Despesas</p>
            <p className="text-2xl font-bold text-red-700 mt-1">{eur(totalDespesas)}</p>
          </CardContent>
        </Card>
        <Card className={totalResultado >= 0 ? "border-green-200 bg-green-50/30" : "border-red-200 bg-red-50/30"}>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">Resultado do Exercício</p>
            <p className={`text-2xl font-bold mt-1 ${totalResultado >= 0 ? "text-green-700" : "text-red-700"}`}>{eur(totalResultado)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de barras simples */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Evolução Mensal {ano}</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-zinc-400">A carregar...</div>
          ) : (
            <div className="flex items-end gap-2 h-48 mt-2">
              {MESES.map((m, i) => {
                const d = dados.find((d) => d.mes === i + 1) ?? { receitas: 0, despesas: 0, resultado: 0 };
                const hRec = (d.receitas / max) * 100;
                const hDesp = (d.despesas / max) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex items-end gap-0.5 h-36">
                      <div className="flex-1 bg-green-400 rounded-t transition-all" style={{ height: `${hRec}%` }} title={`Receitas: ${eur(d.receitas)}`} />
                      <div className="flex-1 bg-red-400 rounded-t transition-all" style={{ height: `${hDesp}%` }} title={`Despesas: ${eur(d.despesas)}`} />
                    </div>
                    <span className="text-xs text-zinc-500">{m}</span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="flex gap-4 mt-3 text-xs text-zinc-500">
            <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-400 rounded" />Receitas</div>
            <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400 rounded" />Despesas</div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela mensal */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Detalhe Mensal</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200">
                <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Mês</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Receitas</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Despesas</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Resultado</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Margem</th>
              </tr>
            </thead>
            <tbody>
              {MESES.map((m, i) => {
                const d = dados.find((d) => d.mes === i + 1) ?? { receitas: 0, despesas: 0, resultado: 0 };
                const margem = d.receitas > 0 ? ((d.resultado / d.receitas) * 100).toFixed(1) : "—";
                return (
                  <tr key={i} className="border-b border-zinc-100 hover:bg-zinc-50">
                    <td className="px-4 py-3 text-sm font-medium text-zinc-800">{m}</td>
                    <td className="px-4 py-3 text-sm text-green-700 text-right">{eur(d.receitas)}</td>
                    <td className="px-4 py-3 text-sm text-red-700 text-right">{eur(d.despesas)}</td>
                    <td className={`px-4 py-3 text-sm font-medium text-right ${d.resultado >= 0 ? "text-green-700" : "text-red-700"}`}>{eur(d.resultado)}</td>
                    <td className="px-4 py-3 text-sm text-zinc-600 text-right">{margem !== "—" ? `${margem}%` : "—"}</td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-zinc-300 bg-zinc-50 font-semibold">
                <td className="px-4 py-3 text-sm">Total</td>
                <td className="px-4 py-3 text-sm text-green-700 text-right">{eur(totalReceitas)}</td>
                <td className="px-4 py-3 text-sm text-red-700 text-right">{eur(totalDespesas)}</td>
                <td className={`px-4 py-3 text-sm text-right ${totalResultado >= 0 ? "text-green-700" : "text-red-700"}`}>{eur(totalResultado)}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 text-right">
                  {totalReceitas > 0 ? `${((totalResultado / totalReceitas) * 100).toFixed(1)}%` : "—"}
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
