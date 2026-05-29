"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, CheckCircle2, Plus, Trash2, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Socio { nome: string; nif: string; niss: string; quota: number; email: string }

export default function EmpresaPage() {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [atcudInfo, setAtcudInfo] = useState<{ serie?: string; codigo?: string } | null>(null);
  const [registandoSerie, setRegistandoSerie] = useState(false);
  const [novaSerie, setNovaSerie] = useState(`FT${new Date().getFullYear()}`);
  const [codigoManual, setCodigoManual] = useState("");
  const [form, setForm] = useState({
    nome: "Flowmatica Lda",
    nif: "",
    niss: "",
    morada: "",
    codigoPostal: "",
    localidade: "",
    cae: "",
    regimeIva: "MENSAL",
    email: "",
    telefone: "",
    iban: "",
    capital: "",
  });
  const [socios, setSocios] = useState<Socio[]>([
    { nome: "", nif: "", niss: "", quota: 50, email: "" },
    { nome: "", nif: "", niss: "", quota: 50, email: "" },
  ]);

  useEffect(() => {
    fetch("/api/empresa").then((r) => r.json()).then((d) => {
      if (!d) return;
      setForm({
        nome: d.nome ?? "",
        nif: d.nif ?? "",
        niss: d.niss ?? "",
        morada: d.morada ?? "",
        codigoPostal: d.codigoPostal ?? "",
        localidade: d.localidade ?? "",
        cae: d.cae ?? "",
        regimeIva: d.regimeIva ?? "MENSAL",
        email: d.email ?? "",
        telefone: d.telefone ?? "",
        iban: d.iban ?? "",
        capital: d.capital ? String(d.capital) : "",
      });
      if (d?.atcudCodigo) setAtcudInfo({ serie: d.atcudSerie, codigo: d.atcudCodigo });
      if (d.socios?.length > 0) {
        setSocios(d.socios.map((s: Socio & { niss?: string }) => ({ nome: s.nome, nif: s.nif, niss: s.niss ?? "", quota: s.quota, email: s.email ?? "" })));
      }
    });
  }, []);

  const updateSocio = (i: number, field: keyof Socio, value: string | number) =>
    setSocios((p) => p.map((s, idx) => idx === i ? { ...s, [field]: value } : s));

  const registarSerie = async () => {
    setRegistandoSerie(true);
    const res = await fetch("/api/at/registar-serie", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serie: novaSerie, tipoDoc: "FT", codigoManual: codigoManual || undefined }),
    });
    const d = await res.json();
    setRegistandoSerie(false);
    if (d.sucesso) {
      setAtcudInfo({ serie: d.serie, codigo: d.codigoValidacao });
      toast.success(d.mensagem);
    } else {
      toast.error(d.erro ?? d.error ?? "Erro ao registar série");
    }
  };

  const guardar = async () => {
    setSaving(true);
    await fetch("/api/empresa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, socios }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-8 space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Building2 className="w-6 h-6 text-blue-600" />
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Empresa</h1>
          <p className="text-sm text-zinc-500">Dados da Flowmatica Lda</p>
        </div>
      </div>

      {/* Dados Empresa */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Identificação</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Nome da Empresa *</Label>
              <Input value={form.nome} onChange={(e) => setForm((p) => ({ ...p, nome: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>NIF *</Label>
              <Input value={form.nif} onChange={(e) => setForm((p) => ({ ...p, nif: e.target.value }))} placeholder="PT000000000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>NISS</Label>
              <Input value={form.niss} onChange={(e) => setForm((p) => ({ ...p, niss: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>CAE</Label>
              <Input value={form.cae} onChange={(e) => setForm((p) => ({ ...p, cae: e.target.value }))} placeholder="62020" />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Morada</Label>
            <Input value={form.morada} onChange={(e) => setForm((p) => ({ ...p, morada: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Código Postal</Label>
              <Input value={form.codigoPostal} onChange={(e) => setForm((p) => ({ ...p, codigoPostal: e.target.value }))} placeholder="0000-000" />
            </div>
            <div className="space-y-1">
              <Label>Localidade</Label>
              <Input value={form.localidade} onChange={(e) => setForm((p) => ({ ...p, localidade: e.target.value }))} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Fiscal */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Informação Fiscal</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Regime IVA</Label>
              <Select value={form.regimeIva} onValueChange={(v) => v && setForm((p) => ({ ...p, regimeIva: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MENSAL">Mensal</SelectItem>
                  <SelectItem value="TRIMESTRAL">Trimestral</SelectItem>
                  <SelectItem value="ISENTO">Isento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Capital Social (€)</Label>
              <Input type="number" min="0" value={form.capital} onChange={(e) => setForm((p) => ({ ...p, capital: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>IBAN</Label>
            <Input value={form.iban} onChange={(e) => setForm((p) => ({ ...p, iban: e.target.value }))} placeholder="PT50..." />
          </div>
        </CardContent>
      </Card>

      {/* Contactos */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Contactos</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label>Telefone</Label>
              <Input value={form.telefone} onChange={(e) => setForm((p) => ({ ...p, telefone: e.target.value }))} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sócios */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Sócios</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setSocios((p) => [...p, { nome: "", nif: "", niss: "", quota: 0, email: "" }])}>
              <Plus className="w-4 h-4 mr-1" />Adicionar Sócio
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {socios.map((s, i) => (
            <div key={i} className="p-4 border rounded-md space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-zinc-700">Sócio {i + 1}</p>
                {socios.length > 1 && (
                  <button onClick={() => setSocios((p) => p.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Nome *</Label>
                  <Input value={s.nome} onChange={(e) => updateSocio(i, "nome", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>NIF *</Label>
                  <Input value={s.nif} onChange={(e) => updateSocio(i, "nif", e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>NISS</Label>
                  <Input value={s.niss} onChange={(e) => updateSocio(i, "niss", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Quota (%)</Label>
                  <Input type="number" min="0" max="100" value={s.quota} onChange={(e) => updateSocio(i, "quota", parseFloat(e.target.value))} />
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input value={s.email} onChange={(e) => updateSocio(i, "email", e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* ATCUD — Série AT */}
      <Card className={atcudInfo?.codigo ? "border-green-200 bg-green-50/20" : "border-amber-200 bg-amber-50/20"}>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Zap className={`w-5 h-5 ${atcudInfo?.codigo ? "text-green-600" : "text-amber-600"}`} />
            <CardTitle className="text-sm">Série AT — ATCUD</CardTitle>
            {atcudInfo?.codigo
              ? <span className="ml-auto text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Ativo</span>
              : <span className="ml-auto text-xs text-amber-600 font-medium">Obrigatório</span>
            }
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {atcudInfo?.codigo ? (
            <div className="p-3 bg-white rounded-xl border border-green-200 space-y-1">
              <p className="text-xs text-zinc-500">Série registada na AT</p>
              <p className="font-mono text-sm font-bold text-zinc-900">{atcudInfo.serie}</p>
              <p className="text-xs text-zinc-500 mt-1">Código de validação</p>
              <p className="font-mono text-sm font-bold text-green-700">{atcudInfo.codigo}</p>
              <p className="text-xs text-zinc-400 mt-1">Exemplo de ATCUD: {atcudInfo.codigo}-1, {atcudInfo.codigo}-2, ...</p>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800">
              Sem ATCUD as faturas não são legalmente válidas em Portugal (obrigatório desde jan. 2023).
            </div>
          )}

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Nome da Série</Label>
                <Input value={novaSerie} onChange={(e) => setNovaSerie(e.target.value)} className="h-10 font-mono" placeholder="FT2026" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Código AT (se já tens)</Label>
                <Input value={codigoManual} onChange={(e) => setCodigoManual(e.target.value)} className="h-10 font-mono" placeholder="Ex: CSDF7T5H" />
              </div>
            </div>
            <p className="text-xs text-zinc-500">
              Obtém o código em <strong>Portal das Finanças → Faturas → Série de Documentos</strong>, ou deixa a app registar automaticamente (requer password AT em Automação).
            </p>
            <Button className="w-full" variant="outline" onClick={registarSerie} disabled={registandoSerie || !novaSerie}>
              {registandoSerie ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />A registar...</> : <><Zap className="w-4 h-4 mr-2" />Registar Série na AT</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={guardar} disabled={saving}>{saving ? "A guardar..." : "Guardar"}</Button>
        {saved && (
          <div className="flex items-center gap-1.5 text-green-600 text-sm">
            <CheckCircle2 className="w-4 h-4" />Guardado com sucesso
          </div>
        )}
      </div>
    </div>
  );
}
