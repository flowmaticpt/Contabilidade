"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface Linha {
  descricao: string;
  quantidade: number;
  precoUnit: number;
  taxaIva: number;
}

interface Cliente { id: string; nome: string; nif: string | null }

function calcLinha(l: Linha) {
  const subtotal = l.quantidade * l.precoUnit;
  const iva = subtotal * (l.taxaIva / 100);
  return { subtotal, iva, total: subtotal + iva };
}

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

export default function NovaFaturaPage() {
  const router = useRouter();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [clienteId, setClienteId] = useState<string>("");
  const [tipo, setTipo] = useState("FATURA");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [dataVenc, setDataVenc] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [linhas, setLinhas] = useState<Linha[]>([{ descricao: "", quantidade: 1, precoUnit: 0, taxaIva: 23 }]);
  const [saving, setSaving] = useState(false);
  const [novoCliente, setNovoCliente] = useState({ nome: "", nif: "" });
  const [showNovoCliente, setShowNovoCliente] = useState(false);

  useEffect(() => {
    fetch("/api/clientes").then((r) => r.json()).then(setClientes);
  }, []);

  const addLinha = () => setLinhas((p) => [...p, { descricao: "", quantidade: 1, precoUnit: 0, taxaIva: 23 }]);
  const removeLinha = (i: number) => setLinhas((p) => p.filter((_, idx) => idx !== i));
  const updateLinha = (i: number, field: keyof Linha, value: string | number) =>
    setLinhas((p) => p.map((l, idx) => idx === i ? { ...l, [field]: value } : l));

  const totais = linhas.reduce((acc, l) => {
    const c = calcLinha(l);
    return { subtotal: acc.subtotal + c.subtotal, iva: acc.iva + c.iva, total: acc.total + c.total };
  }, { subtotal: 0, iva: 0, total: 0 });

  const criarCliente = async () => {
    const r = await fetch("/api/clientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(novoCliente),
    });
    const c = await r.json();
    setClientes((p) => [...p, c]);
    setClienteId(c.id);
    setShowNovoCliente(false);
    setNovoCliente({ nome: "", nif: "" });
  };

  const submeter = async () => {
    if (linhas.some((l) => !l.descricao)) return alert("Preenche a descrição de todas as linhas");
    setSaving(true);
    await fetch("/api/faturas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipo,
        data,
        dataVenc: dataVenc || null,
        clienteId: clienteId || null,
        subtotal: totais.subtotal,
        ivaTotal: totais.iva,
        total: totais.total,
        observacoes: observacoes || null,
        linhas: linhas.map((l) => ({ ...l, ...calcLinha(l) })),
      }),
    });
    router.push("/faturacao");
  };

  return (
    <div className="p-8 space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/faturacao">
          <Button variant="ghost" size="sm"><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
        </Link>
        <h1 className="text-2xl font-semibold text-zinc-900">Nova Fatura</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dados gerais */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-sm">Dados da Fatura</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Tipo</Label>
                <Select value={tipo} onValueChange={(v) => v && setTipo(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FATURA">Fatura</SelectItem>
                    <SelectItem value="FATURA_SIMPLIFICADA">Fatura Simplificada</SelectItem>
                    <SelectItem value="NOTA_CREDITO">Nota de Crédito</SelectItem>
                    <SelectItem value="RECIBO">Recibo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Data</Label>
                <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label>Cliente</Label>
                <button onClick={() => setShowNovoCliente(!showNovoCliente)} className="text-xs text-blue-600 hover:underline">
                  + Novo Cliente
                </button>
              </div>
              {showNovoCliente ? (
                <div className="border rounded-md p-3 space-y-2 bg-blue-50">
                  <Input placeholder="Nome do cliente *" value={novoCliente.nome} onChange={(e) => setNovoCliente((p) => ({ ...p, nome: e.target.value }))} />
                  <Input placeholder="NIF" value={novoCliente.nif} onChange={(e) => setNovoCliente((p) => ({ ...p, nif: e.target.value }))} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={criarCliente} disabled={!novoCliente.nome}>Criar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setShowNovoCliente(false)}>Cancelar</Button>
                  </div>
                </div>
              ) : (
                <Select value={clienteId} onValueChange={(v) => v && setClienteId(v)}>
                  <SelectTrigger><SelectValue placeholder="Consumidor Final" /></SelectTrigger>
                  <SelectContent>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}{c.nif ? ` (${c.nif})` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-1">
              <Label>Data de Vencimento (opcional)</Label>
              <Input type="date" value={dataVenc} onChange={(e) => setDataVenc(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Totais */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Resumo</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Subtotal</span>
              <span>{eur(totais.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">IVA</span>
              <span>{eur(totais.iva)}</span>
            </div>
            <div className="flex justify-between font-semibold text-base border-t pt-3">
              <span>Total</span>
              <span>{eur(totais.total)}</span>
            </div>
            <Button className="w-full mt-4" onClick={submeter} disabled={saving}>
              {saving ? "A guardar..." : "Emitir Fatura"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Linhas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Linhas</CardTitle>
            <Button size="sm" variant="outline" onClick={addLinha}><Plus className="w-4 h-4 mr-1" />Adicionar Linha</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-zinc-500 px-1">
              <span className="col-span-5">Descrição</span>
              <span className="col-span-1">Qtd</span>
              <span className="col-span-2">Preço Unit.</span>
              <span className="col-span-1">IVA %</span>
              <span className="col-span-2 text-right">Total</span>
              <span className="col-span-1"></span>
            </div>
            {linhas.map((l, i) => {
              const { total } = calcLinha(l);
              return (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <Input
                      placeholder="Descrição do serviço"
                      value={l.descricao}
                      onChange={(e) => updateLinha(i, "descricao", e.target.value)}
                    />
                  </div>
                  <div className="col-span-1">
                    <Input
                      type="number" min="0" step="0.01"
                      value={l.quantidade}
                      onChange={(e) => updateLinha(i, "quantidade", parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number" min="0" step="0.01"
                      value={l.precoUnit}
                      onChange={(e) => updateLinha(i, "precoUnit", parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-1">
                    <Select value={String(l.taxaIva)} onValueChange={(v) => v && updateLinha(i, "taxaIva", parseInt(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="23">23%</SelectItem>
                        <SelectItem value="13">13%</SelectItem>
                        <SelectItem value="6">6%</SelectItem>
                        <SelectItem value="0">0%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2 text-right text-sm font-medium">{eur(total)}</div>
                  <div className="col-span-1 flex justify-end">
                    {linhas.length > 1 && (
                      <Button size="sm" variant="ghost" onClick={() => removeLinha(i)} className="text-red-500 hover:text-red-700 h-8 w-8 p-0">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Observações */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Observações</CardTitle></CardHeader>
        <CardContent>
          <Textarea
            placeholder="Observações (opcional)"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={3}
          />
        </CardContent>
      </Card>
    </div>
  );
}
