"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const CONTAS: Record<string, string> = {
  "211": "Clientes — c/c",
  "221": "Fornecedores — c/c",
  "231": "Remunerações a pagar",
  "241": "Estado — IVA",
  "245": "Seg. Social — entidade",
  "711": "Vendas de serviços",
  "62": "FSE",
  "621": "Subcontratos",
  "622": "Comunicação",
  "623": "Publicidade",
  "625": "Deslocações",
  "626": "Rendas",
  "629": "Outros FSE",
  "63": "Gastos com pessoal",
  "635": "Encargos sociais",
  "637": "Seguros",
};

interface Lancamento {
  id: string;
  data: string;
  descricao: string;
  contaDb: string;
  contaCr: string;
  valor: number;
}

export default function ContabilidadePage() {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [loading, setLoading] = useState(true);
  const anoAtual = new Date().getFullYear();

  useEffect(() => {
    fetch("/api/lancamentos").then((r) => r.json()).then((d) => {
      setLancamentos(d);
      setLoading(false);
    });
  }, []);

  const totalDebito = lancamentos.reduce((s, l) => s + l.valor, 0);

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Contabilidade</h1>
        <p className="text-sm text-zinc-500 mt-1">Diário de lançamentos (SNC)</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">Total Lançamentos</p>
            <p className="text-2xl font-bold mt-1">{lancamentos.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wide">Volume Total</p>
            <p className="text-2xl font-bold mt-1">{eur(totalDebito)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Diário de Lançamentos</CardTitle></CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-zinc-400">A carregar...</div>
          ) : lancamentos.length === 0 ? (
            <div className="p-12 text-center text-zinc-400">
              <p>Nenhum lançamento ainda.</p>
              <p className="text-sm mt-1">Os lançamentos são criados automaticamente ao registar faturas e despesas.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Data</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Descrição</th>
                  <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Débito</th>
                  <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Crédito</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Valor</th>
                </tr>
              </thead>
              <tbody>
                {lancamentos.map((l) => (
                  <tr key={l.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                    <td className="px-4 py-3 text-sm text-zinc-600">{format(parseISO(l.data), "d/M/yyyy")}</td>
                    <td className="px-4 py-3 text-sm text-zinc-800">{l.descricao}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-mono text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                        {l.contaDb} — {CONTAS[l.contaDb] ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-mono text-xs bg-zinc-100 text-zinc-700 px-2 py-0.5 rounded">
                        {l.contaCr} — {CONTAS[l.contaCr] ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900 text-right">{eur(l.valor)}</td>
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
