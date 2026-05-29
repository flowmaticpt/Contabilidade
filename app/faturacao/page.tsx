"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, FileText, Download } from "lucide-react";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";
import Link from "next/link";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

interface Fatura {
  id: string;
  numero: string;
  tipo: string;
  data: string;
  dataVenc: string | null;
  total: number;
  ivaTotal: number;
  subtotal: number;
  estado: string;
  cliente: { nome: string } | null;
}

const ESTADO_BADGE: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  EMITIDA: "secondary",
  PAGA: "default",
  ANULADA: "destructive",
};

export default function FaturacaoPage() {
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/faturas")
      .then((r) => r.json())
      .then((d) => { setFaturas(d.faturas); setTotal(d.total); setLoading(false); });
  }, []);

  const marcarPaga = async (id: string) => {
    await fetch(`/api/faturas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: "PAGA" }),
    });
    setFaturas((prev) => prev.map((f) => f.id === id ? { ...f, estado: "PAGA" } : f));
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Faturação</h1>
          <p className="text-sm text-zinc-500 mt-1">{total} fatura{total !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/faturacao/nova">
          <Button><Plus className="w-4 h-4 mr-2" />Nova Fatura</Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-zinc-400">A carregar...</div>
          ) : faturas.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
              <p className="text-zinc-500 font-medium">Nenhuma fatura ainda</p>
              <p className="text-zinc-400 text-sm mt-1">Cria a tua primeira fatura</p>
              <Link href="/faturacao/nova">
                <Button className="mt-4" size="sm"><Plus className="w-4 h-4 mr-1" />Nova Fatura</Button>
              </Link>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Número</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Cliente</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Data</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Vencimento</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Subtotal</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IVA</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Total</th>
                  <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {faturas.map((f) => (
                  <tr key={f.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-mono font-medium text-blue-600">{f.numero}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700">{f.cliente?.nome ?? "Consumidor Final"}</td>
                    <td className="px-4 py-3 text-sm text-zinc-600">{format(parseISO(f.data), "d/M/yyyy")}</td>
                    <td className="px-4 py-3 text-sm text-zinc-600">{f.dataVenc ? format(parseISO(f.dataVenc), "d/M/yyyy") : "—"}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(f.subtotal)}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(f.ivaTotal)}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-zinc-900 text-right">{eur(f.total)}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={ESTADO_BADGE[f.estado] ?? "outline"}>{f.estado}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-zinc-400 hover:text-zinc-700"
                        onClick={() => window.open(`/api/faturas/${f.id}/pdf`, "_blank")} title="Descarregar PDF">
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                      {f.estado === "EMITIDA" && (
                        <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => marcarPaga(f.id)}>
                          Marcar Paga
                        </Button>
                      )}
                    </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
