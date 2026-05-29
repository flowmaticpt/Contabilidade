"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, ShoppingCart } from "lucide-react";
import { format, parseISO } from "date-fns";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const CATEGORIAS = [
  { value: "FORNECEDORES", label: "Fornecedores / Serviços", conta: "62" },
  { value: "PESSOAL", label: "Pessoal", conta: "63" },
  { value: "RENDA", label: "Rendas e Alugueres", conta: "626" },
  { value: "COMUNICACOES", label: "Comunicações", conta: "622" },
  { value: "SEGUROS", label: "Seguros", conta: "637" },
  { value: "MARKETING", label: "Marketing / Publicidade", conta: "623" },
  { value: "DESLOCACOES", label: "Deslocações e Estadas", conta: "625" },
  { value: "SOFTWARE", label: "Software / Licenças", conta: "621" },
  { value: "OUTRAS", label: "Outras Despesas", conta: "629" },
];

interface Despesa {
  id: string;
  data: string;
  descricao: string;
  categoria: string;
  subtotal: number;
  iva: number;
  total: number;
  estado: string;
  fornecedor: { nome: string } | null;
}

export default function DespesasPage() {
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    data: new Date().toISOString().slice(0, 10),
    descricao: "",
    categoria: "FORNECEDORES",
    subtotal: "",
    taxaIva: "23",
    documento: "",
  });

  const carregar = () => {
    fetch("/api/despesas").then((r) => r.json()).then((d) => {
      setDespesas(d.despesas);
      setTotal(d.total);
      setLoading(false);
    });
  };

  useEffect(() => { carregar(); }, []);

  const subtotalNum = parseFloat(form.subtotal) || 0;
  const ivaNum = subtotalNum * (parseInt(form.taxaIva) / 100);
  const totalNum = subtotalNum + ivaNum;

  const submeter = async () => {
    if (!form.descricao || !form.subtotal) return alert("Preenche os campos obrigatórios");
    setSaving(true);
    const cat = CATEGORIAS.find((c) => c.value === form.categoria);
    await fetch("/api/despesas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        subtotal: subtotalNum,
        iva: ivaNum,
        total: totalNum,
        contaSnc: cat?.conta ?? "62",
      }),
    });
    setSaving(false);
    setShowForm(false);
    setForm({ data: new Date().toISOString().slice(0, 10), descricao: "", categoria: "FORNECEDORES", subtotal: "", taxaIva: "23", documento: "" });
    carregar();
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Despesas</h1>
          <p className="text-sm text-zinc-500 mt-1">{total} registo{total !== 1 ? "s" : ""}</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4 mr-2" />Nova Despesa
        </Button>
      </div>

      {showForm && (
        <Card className="border-blue-200 bg-blue-50/30">
          <CardContent className="pt-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Descrição *</Label>
                <Input placeholder="Ex: Subscrição AWS" value={form.descricao} onChange={(e) => setForm((p) => ({ ...p, descricao: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Data *</Label>
                <Input type="date" value={form.data} onChange={(e) => setForm((p) => ({ ...p, data: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Categoria *</Label>
                <Select value={form.categoria} onValueChange={(v) => v && setForm((p) => ({ ...p, categoria: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Nº Documento</Label>
                <Input placeholder="Ex: FT 2026/123" value={form.documento} onChange={(e) => setForm((p) => ({ ...p, documento: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label>Valor s/ IVA *</Label>
                <Input type="number" min="0" step="0.01" placeholder="0.00" value={form.subtotal} onChange={(e) => setForm((p) => ({ ...p, subtotal: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Taxa IVA</Label>
                <Select value={form.taxaIva} onValueChange={(v) => v && setForm((p) => ({ ...p, taxaIva: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="23">23%</SelectItem>
                    <SelectItem value="13">13%</SelectItem>
                    <SelectItem value="6">6%</SelectItem>
                    <SelectItem value="0">0% (isento)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Total c/ IVA</Label>
                <div className="h-9 flex items-center px-3 bg-zinc-100 rounded-md text-sm font-medium">{eur(totalNum)}</div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={submeter} disabled={saving}>{saving ? "A guardar..." : "Guardar"}</Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-zinc-400">A carregar...</div>
          ) : despesas.length === 0 ? (
            <div className="p-12 text-center">
              <ShoppingCart className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
              <p className="text-zinc-500 font-medium">Nenhuma despesa ainda</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Data</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Descrição</th>
                  <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Categoria</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Subtotal</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IVA</th>
                  <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Total</th>
                </tr>
              </thead>
              <tbody>
                {despesas.map((d) => (
                  <tr key={d.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-zinc-600">{format(parseISO(d.data), "d/M/yyyy")}</td>
                    <td className="px-4 py-3 text-sm text-zinc-800">{d.descricao}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-xs">
                        {CATEGORIAS.find((c) => c.value === d.categoria)?.label ?? d.categoria}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(d.subtotal)}</td>
                    <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(d.iva)}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-zinc-900 text-right">{eur(d.total)}</td>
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
