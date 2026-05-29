"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { format, parseISO, isPast, isBefore, addDays } from "date-fns";
import { pt } from "date-fns/locale";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const TIPO_LABELS: Record<string, string> = {
  COMUNICACAO_AT: "Comunicação AT",
  DMR: "DMR / Segurança Social",
  IVA_MENSAL: "IVA Periódico",
  MODELO22: "Modelo 22 (IRC)",
  IES: "IES / Declaração Anual",
  PAG_CONTA_IRC: "Pagamento por Conta IRC",
  RETENCOES_IRS: "Retenções IRS",
};

const TIPO_CORES: Record<string, string> = {
  COMUNICACAO_AT: "bg-blue-100 text-blue-800",
  DMR: "bg-purple-100 text-purple-800",
  IVA_MENSAL: "bg-amber-100 text-amber-800",
  MODELO22: "bg-red-100 text-red-800",
  IES: "bg-red-100 text-red-800",
  PAG_CONTA_IRC: "bg-orange-100 text-orange-800",
  RETENCOES_IRS: "bg-pink-100 text-pink-800",
};

interface Obrigacao {
  id: string;
  tipo: string;
  descricao: string;
  prazo: string;
  estado: string;
  mes: number | null;
}

export default function CalendarioPage() {
  const [obrigacoes, setObrigacoes] = useState<Obrigacao[]>([]);
  const [filtroMes, setFiltroMes] = useState<string>("todos");
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [loading, setLoading] = useState(true);
  const now = new Date();

  const carregar = () => {
    fetch("/api/obrigacoes").then((r) => r.json()).then((d) => {
      setObrigacoes(d);
      setLoading(false);
    });
  };

  useEffect(() => {
    // Seed on load
    fetch("/api/obrigacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) })
      .then(() => carregar());
  }, []);

  const marcarConcluida = async (id: string) => {
    await fetch("/api/obrigacoes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, estado: "CONCLUIDA" }),
    });
    setObrigacoes((prev) => prev.map((o) => o.id === id ? { ...o, estado: "CONCLUIDA" } : o));
  };

  const filtradas = obrigacoes.filter((o) => {
    if (filtroMes !== "todos" && o.mes !== parseInt(filtroMes)) return false;
    if (filtroEstado !== "todos" && o.estado !== filtroEstado) return false;
    return true;
  });

  const pendentes = obrigacoes.filter((o) => o.estado === "PENDENTE").length;
  const concluidas = obrigacoes.filter((o) => o.estado === "CONCLUIDA").length;
  const atrasadas = obrigacoes.filter((o) => o.estado === "PENDENTE" && isPast(parseISO(o.prazo))).length;

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Calendário Fiscal 2026</h1>
        <p className="text-sm text-zinc-500 mt-1">Todas as obrigações declarativas e de pagamento</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className={atrasadas > 0 ? "border-red-200 bg-red-50/30" : ""}>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className={`w-8 h-8 ${atrasadas > 0 ? "text-red-500" : "text-zinc-300"}`} />
            <div>
              <p className="text-2xl font-bold text-zinc-900">{atrasadas}</p>
              <p className="text-xs text-zinc-500">Em Atraso</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Clock className="w-8 h-8 text-amber-500" />
            <div>
              <p className="text-2xl font-bold text-zinc-900">{pendentes}</p>
              <p className="text-xs text-zinc-500">Pendentes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
            <div>
              <p className="text-2xl font-bold text-zinc-900">{concluidas}</p>
              <p className="text-xs text-zinc-500">Concluídas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex gap-3">
        <Select value={filtroMes} onValueChange={(v) => v && setFiltroMes(v)}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Todos os meses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os meses</SelectItem>
            {MESES.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtroEstado} onValueChange={(v) => v && setFiltroEstado(v)}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Todos" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="PENDENTE">Pendente</SelectItem>
            <SelectItem value="CONCLUIDA">Concluída</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-zinc-400">A carregar...</div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Prazo</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Tipo</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Descrição</th>
                  <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((o) => {
                  const prazo = parseISO(o.prazo);
                  const atrasada = o.estado === "PENDENTE" && isPast(prazo);
                  const urgente = o.estado === "PENDENTE" && !atrasada && isBefore(prazo, addDays(now, 7));
                  return (
                    <tr key={o.id} className={`border-b border-zinc-100 hover:bg-zinc-50 transition-colors ${o.estado === "CONCLUIDA" ? "opacity-50" : ""}`}>
                      <td className="px-4 py-3">
                        <p className={`text-sm font-medium ${atrasada ? "text-red-600" : urgente ? "text-amber-600" : "text-zinc-700"}`}>
                          {format(prazo, "d 'de' MMMM", { locale: pt })}
                        </p>
                        {atrasada && <p className="text-xs text-red-500">ATRASADO</p>}
                        {urgente && <p className="text-xs text-amber-500">Esta semana</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${TIPO_CORES[o.tipo] ?? "bg-zinc-100 text-zinc-700"}`}>
                          {TIPO_LABELS[o.tipo] ?? o.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-700">{o.descricao}</td>
                      <td className="px-4 py-3 text-center">
                        {o.estado === "CONCLUIDA" ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto" />
                        ) : atrasada ? (
                          <AlertTriangle className="w-5 h-5 text-red-500 mx-auto" />
                        ) : (
                          <Clock className="w-5 h-5 text-amber-500 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {o.estado === "PENDENTE" && (
                          <Button size="sm" variant="ghost" className="text-xs h-7 text-green-700 hover:text-green-900" onClick={() => marcarConcluida(o.id)}>
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Feito
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
