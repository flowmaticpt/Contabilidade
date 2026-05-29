"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const SS_EMP = 0.11;
const SS_ENT = 0.2375;

interface Funcionario {
  id: string;
  nome: string;
  nif: string;
  categoria: string;
  salarioBase: number;
  taxaIrs: number;
}

interface Remuneracao {
  id: string;
  mes: number;
  ano: number;
  salarioBase: number;
  subsidios: number;
  descontosIrs: number;
  descontoSsEmp: number;
  contribSsEnt: number;
  liquido: number;
  estado: string;
  funcionario: { nome: string };
}

export default function SalariosPage() {
  const anoAtual = new Date().getFullYear();
  const mesAtual = new Date().getMonth() + 1;

  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [remuneracoes, setRemuneracoes] = useState<Remuneracao[]>([]);
  const [showAddFunc, setShowAddFunc] = useState(false);
  const [showProcessar, setShowProcessar] = useState(false);
  const [ano, setAno] = useState(String(anoAtual));
  const [saving, setSaving] = useState(false);

  const [formFunc, setFormFunc] = useState({ nome: "", nif: "", niss: "", categoria: "GERENTE", salarioBase: "", taxaIrs: "0", dataInicio: new Date().toISOString().slice(0, 10) });
  const [formRem, setFormRem] = useState({ funcionarioId: "", mes: String(mesAtual), ano: String(anoAtual), salarioBase: "", subsidios: "0", taxaIrs: "0" });

  const carregar = () => {
    Promise.all([
      fetch("/api/funcionarios").then((r) => r.json()),
      fetch(`/api/remuneracoes?ano=${ano}`).then((r) => r.json()),
    ]).then(([fs, rs]) => { setFuncionarios(fs); setRemuneracoes(rs); });
  };

  useEffect(() => { carregar(); }, [ano]);

  const addFuncionario = async () => {
    if (!formFunc.nome || !formFunc.nif || !formFunc.salarioBase) return alert("Preenche os campos obrigatórios");
    setSaving(true);
    await fetch("/api/funcionarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...formFunc, salarioBase: parseFloat(formFunc.salarioBase) }),
    });
    setSaving(false);
    setShowAddFunc(false);
    setFormFunc({ nome: "", nif: "", niss: "", categoria: "GERENTE", salarioBase: "", taxaIrs: "0", dataInicio: new Date().toISOString().slice(0, 10) });
    carregar();
  };

  const processarSalario = async () => {
    if (!formRem.funcionarioId || !formRem.salarioBase) return alert("Preenche os campos obrigatórios");
    setSaving(true);
    await fetch("/api/remuneracoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formRem),
    });
    setSaving(false);
    setShowProcessar(false);
    carregar();
  };

  // Preview calculations
  const salBruto = parseFloat(formRem.salarioBase || "0") + parseFloat(formRem.subsidios || "0");
  const taxaIrsRem = parseFloat(formRem.taxaIrs || "0") / 100;
  const descontoSs = salBruto * SS_EMP;
  const descontoIrs = (salBruto - descontoSs) * taxaIrsRem;
  const liquido = salBruto - descontoSs - descontoIrs;
  const custoEnt = salBruto + salBruto * SS_ENT;

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Salários</h1>
          <p className="text-sm text-zinc-500 mt-1">Processamento de Remunerações</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowAddFunc(!showAddFunc)}>
            <Plus className="w-4 h-4 mr-1" />Colaborador
          </Button>
          <Button onClick={() => setShowProcessar(!showProcessar)} disabled={funcionarios.length === 0}>
            <Plus className="w-4 h-4 mr-1" />Processar Salário
          </Button>
        </div>
      </div>

      <Tabs defaultValue="remuneracoes">
        <TabsList>
          <TabsTrigger value="remuneracoes">Remunerações</TabsTrigger>
          <TabsTrigger value="colaboradores">Colaboradores ({funcionarios.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="remuneracoes" className="space-y-4">
          {showProcessar && (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardHeader><CardTitle className="text-sm">Processar Remuneração</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label>Colaborador *</Label>
                    <Select value={formRem.funcionarioId} onValueChange={(v) => {
                      if (!v) return;
                      const f = funcionarios.find((f) => f.id === v);
                      setFormRem((p) => ({ ...p, funcionarioId: v, salarioBase: f ? String(f.salarioBase) : p.salarioBase, taxaIrs: f ? String(f.taxaIrs) : p.taxaIrs }));
                    }}>
                      <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                      <SelectContent>
                        {funcionarios.map((f) => (
                          <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Mês</Label>
                    <Select value={formRem.mes} onValueChange={(v) => v && setFormRem((p) => ({ ...p, mes: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {MESES.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Ano</Label>
                    <Input value={formRem.ano} onChange={(e) => setFormRem((p) => ({ ...p, ano: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label>Salário Base *</Label>
                    <Input type="number" min="0" step="0.01" value={formRem.salarioBase} onChange={(e) => setFormRem((p) => ({ ...p, salarioBase: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Subsídios</Label>
                    <Input type="number" min="0" step="0.01" value={formRem.subsidios} onChange={(e) => setFormRem((p) => ({ ...p, subsidios: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Taxa IRS (%)</Label>
                    <Input type="number" min="0" max="100" step="0.1" value={formRem.taxaIrs} onChange={(e) => setFormRem((p) => ({ ...p, taxaIrs: e.target.value }))} />
                  </div>
                </div>

                {/* Preview */}
                {salBruto > 0 && (
                  <div className="bg-white rounded-md border p-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="space-y-2">
                      <div className="flex justify-between"><span className="text-zinc-500">Salário Bruto</span><span className="font-medium">{eur(salBruto)}</span></div>
                      <div className="flex justify-between"><span className="text-zinc-500">Desconto SS (11%)</span><span className="text-red-600">-{eur(descontoSs)}</span></div>
                      <div className="flex justify-between"><span className="text-zinc-500">Retenção IRS ({formRem.taxaIrs}%)</span><span className="text-red-600">-{eur(descontoIrs)}</span></div>
                      <div className="flex justify-between font-semibold border-t pt-2"><span>Líquido a Receber</span><span className="text-green-700">{eur(liquido)}</span></div>
                    </div>
                    <div className="space-y-2 border-l pl-4">
                      <p className="text-xs font-medium text-zinc-500 uppercase">Custo Total Entidade</p>
                      <div className="flex justify-between"><span className="text-zinc-500">Salário Bruto</span><span>{eur(salBruto)}</span></div>
                      <div className="flex justify-between"><span className="text-zinc-500">SS Entidade (23.75%)</span><span className="text-red-600">+{eur(salBruto * SS_ENT)}</span></div>
                      <div className="flex justify-between font-semibold border-t pt-2"><span>Total</span><span>{eur(custoEnt)}</span></div>
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button onClick={processarSalario} disabled={saving}>{saving ? "A processar..." : "Processar"}</Button>
                  <Button variant="ghost" onClick={() => setShowProcessar(false)}>Cancelar</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end">
            <Select value={ano} onValueChange={(v) => v && setAno(v)}>
              <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[anoAtual - 1, anoAtual].map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              {remuneracoes.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                  <p className="text-zinc-500">Nenhuma remuneração processada</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200">
                      <th className="text-left text-xs font-medium text-zinc-500 px-4 py-3">Colaborador</th>
                      <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Período</th>
                      <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Bruto</th>
                      <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">SS (11%)</th>
                      <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">IRS</th>
                      <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Líquido</th>
                      <th className="text-right text-xs font-medium text-zinc-500 px-4 py-3">Custo Total</th>
                      <th className="text-center text-xs font-medium text-zinc-500 px-4 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {remuneracoes.map((r) => (
                      <tr key={r.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                        <td className="px-4 py-3 text-sm font-medium text-zinc-800">{r.funcionario.nome}</td>
                        <td className="px-4 py-3 text-sm text-zinc-600 text-center">{MESES[r.mes - 1]} {r.ano}</td>
                        <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(r.salarioBase + r.subsidios)}</td>
                        <td className="px-4 py-3 text-sm text-red-600 text-right">-{eur(r.descontoSsEmp)}</td>
                        <td className="px-4 py-3 text-sm text-red-600 text-right">-{eur(r.descontosIrs)}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-green-700 text-right">{eur(r.liquido)}</td>
                        <td className="px-4 py-3 text-sm text-zinc-700 text-right">{eur(r.salarioBase + r.subsidios + r.contribSsEnt)}</td>
                        <td className="px-4 py-3 text-center">
                          <Badge variant="outline" className="text-xs">{r.estado}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="colaboradores" className="space-y-4">
          {showAddFunc && (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardHeader><CardTitle className="text-sm">Novo Colaborador</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Nome *</Label>
                    <Input value={formFunc.nome} onChange={(e) => setFormFunc((p) => ({ ...p, nome: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Categoria</Label>
                    <Select value={formFunc.categoria} onValueChange={(v) => v && setFormFunc((p) => ({ ...p, categoria: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GERENTE">Gerente</SelectItem>
                        <SelectItem value="TRABALHADOR">Trabalhador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>NIF *</Label>
                    <Input value={formFunc.nif} onChange={(e) => setFormFunc((p) => ({ ...p, nif: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>NISS</Label>
                    <Input value={formFunc.niss} onChange={(e) => setFormFunc((p) => ({ ...p, niss: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label>Salário Base *</Label>
                    <Input type="number" min="0" step="0.01" value={formFunc.salarioBase} onChange={(e) => setFormFunc((p) => ({ ...p, salarioBase: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Taxa IRS habitual (%)</Label>
                    <Input type="number" min="0" max="100" value={formFunc.taxaIrs} onChange={(e) => setFormFunc((p) => ({ ...p, taxaIrs: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Data Início</Label>
                    <Input type="date" value={formFunc.dataInicio} onChange={(e) => setFormFunc((p) => ({ ...p, dataInicio: e.target.value }))} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={addFuncionario} disabled={saving}>{saving ? "A guardar..." : "Guardar"}</Button>
                  <Button variant="ghost" onClick={() => setShowAddFunc(false)}>Cancelar</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {funcionarios.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Users className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                <p className="text-zinc-500">Nenhum colaborador ainda</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {funcionarios.map((f) => (
                <Card key={f.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-zinc-900">{f.nome}</p>
                        <p className="text-sm text-zinc-500">NIF: {f.nif}</p>
                      </div>
                      <Badge variant="outline">{f.categoria}</Badge>
                    </div>
                    <div className="mt-3 pt-3 border-t grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-zinc-500">Salário Base:</span><span className="ml-2 font-medium">{eur(f.salarioBase)}</span></div>
                      <div><span className="text-zinc-500">Taxa IRS:</span><span className="ml-2 font-medium">{f.taxaIrs}%</span></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
