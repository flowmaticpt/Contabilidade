"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw } from "lucide-react";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

interface Periodo {
  id: string;
  ano: number;
  mes: number | null;
  ivaLiquidado: number;
  ivaDedutivel: number;
  ivaPagar: number;
  estado: string;
}

export default function IVAPage() {
  const anoAtual = new Date().getFullYear();
  const [ano, setAno] = useState(String(anoAtual));
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [loading, setLoading] = useState(false);

  const carregar = () => {
    setLoading(true);
    fetch(`/api/iva?ano=${ano}`).then((r) => r.json()).then((d) => {
      setPeriodos(d);
      setLoading(false);
    });
  };

  useEffect(() => { carregar(); }, [ano]);

  const apurar = async (mes: number) => {
    await fetch("/api/iva", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ano: parseInt(ano), mes }),
    });
    carregar();
  };

  const apurarTodos = async () => {
    for (let m = 1; m <= 12; m++) await apurar(m);
  };

  const totalLiquidado = periodos.reduce((s, p) => s + p.ivaLiquidado, 0);
  const totalDedutivel = periodos.reduce((s, p) => s + p.ivaDedutivel, 0);
  const totalPagar = periodos.reduce((s, p) => s + p.ivaPagar, 0);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">IVA</h1>
          <p className="text-sm text-zinc-500 mt-1">Apuramento de IVA</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={ano} onValueChange={(v) => v && setAno(v)}>
            <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[anoAtual - 1, anoAtual, anoAtual + 1].map((a) => (
                <SelectItem key={a} value={String(a)}>{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={apurarTodos}>
            <RefreshCw className="w-4 h-4 mr-2" />Apurar Todos
          </Button>
        </div>
      </div>

      {/* Resumo anual */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">IVA Liquidado (Vendas)</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{eur(totalLiquidado)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">IVA Dedutível (Compras)</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{eur(totalDedutivel)}</p>
          </CardContent>
        </Card>
        <Card className={totalPagar > 0 ? "border-amber-200 bg-amber-50/30" : "border-green-200 bg-green-50/30"}>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">{totalPagar >= 0 ? "IVA a Pagar" : "IVA a Recuperar"}</p>
            <p className={`text-2xl font-bold mt-1 ${totalPagar > 0 ? "text-amber-700" : "text-green-700"}`}>{eur(Math.abs(totalPagar))}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela mensal */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Detalhe Mensal {ano}</CardTitle></CardHeader>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200">
                <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Mês</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IVA Liquidado</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IVA Dedutível</th>
                <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IVA a Pagar</th>
                <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {MESES.map((mes, i) => {
                const p = periodos.find((p) => p.mes === i + 1);
                return (
                  <tr key={i} className="border-b border-zinc-100 hover:bg-zinc-50">
                    <td className="px-4 py-3 text-sm font-medium text-zinc-800">{mes}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{p ? eur(p.ivaLiquidado) : "—"}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{p ? eur(p.ivaDedutivel) : "—"}</td>
                    <td className="px-4 py-3 text-sm font-medium text-right">
                      {p ? (
                        <span className={p.ivaPagar >= 0 ? "text-amber-700" : "text-green-700"}>{eur(Math.abs(p.ivaPagar))}</span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {p ? (
                        <Badge variant={p.estado === "SUBMETIDO" ? "default" : "outline"} className="text-xs">
                          {p.estado}
                        </Badge>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => apurar(i + 1)}>
                        {p ? "Re-apurar" : "Apurar"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
