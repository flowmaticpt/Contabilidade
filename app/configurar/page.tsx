"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Building2, Users, ChevronRight, Sparkles } from "lucide-react";
import { toast } from "sonner";

const passos = ["Empresa", "Sócios", "Pronto"];

export default function ConfigurarPage() {
  const router = useRouter();
  const [passo, setPasso] = useState(0);
  const [saving, setSaving] = useState(false);

  const [empresa, setEmpresa] = useState({
    nome: "Flowmatica Lda",
    nif: "",
    cae: "",
    regimeIva: "MENSAL",
    email: "",
  });

  const [socios, setSocios] = useState([
    { nome: "", nif: "", quota: 50 },
    { nome: "", nif: "", quota: 50 },
  ]);

  const avancar = () => setPasso((p) => Math.min(p + 1, 2));

  const guardar = async () => {
    setSaving(true);
    try {
      await fetch("/api/empresa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...empresa, socios }),
      });
      // Seed fiscal calendar
      await fetch("/api/obrigacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seed: true }),
      });
      setPasso(2);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-600 to-blue-800 flex flex-col">
      {/* Header */}
      <div className="px-6 pt-12 pb-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-4">
          <span className="text-white text-3xl font-bold">F</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Bem-vindo à Flowmatica</h1>
        <p className="text-blue-200 mt-1 text-sm">Configura em 2 minutos</p>
      </div>

      {/* Progress */}
      <div className="px-8 pb-6">
        <div className="flex items-center justify-between">
          {passos.map((p, i) => (
            <div key={i} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
                i < passo ? "bg-white text-blue-600" : i === passo ? "bg-white text-blue-600 ring-4 ring-white/30" : "bg-white/20 text-white/60"
              }`}>
                {i < passo ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              {i < passos.length - 1 && (
                <div className={`h-0.5 w-16 mx-1 ${i < passo ? "bg-white" : "bg-white/20"}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Card */}
      <div className="flex-1 bg-white rounded-t-3xl mx-0 px-6 pt-8 pb-6">

        {/* Passo 0: Empresa */}
        {passo === 0 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-semibold text-zinc-900">Dados da Empresa</h2>
                <p className="text-sm text-zinc-500">Informação básica da tua empresa</p>
              </div>
            </div>

            <div className="space-y-1">
              <Label>Nome da Empresa *</Label>
              <Input
                value={empresa.nome}
                onChange={(e) => setEmpresa((p) => ({ ...p, nome: e.target.value }))}
                className="h-12 text-base"
                placeholder="Ex: Flowmatica Lda"
              />
            </div>
            <div className="space-y-1">
              <Label>NIF *</Label>
              <Input
                value={empresa.nif}
                onChange={(e) => setEmpresa((p) => ({ ...p, nif: e.target.value }))}
                className="h-12 text-base"
                placeholder="514 000 000"
                inputMode="numeric"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>CAE</Label>
                <Input
                  value={empresa.cae}
                  onChange={(e) => setEmpresa((p) => ({ ...p, cae: e.target.value }))}
                  className="h-12"
                  placeholder="62020"
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <Label>Regime IVA</Label>
                <Select value={empresa.regimeIva} onValueChange={(v) => v && setEmpresa((p) => ({ ...p, regimeIva: v }))}>
                  <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MENSAL">Mensal</SelectItem>
                    <SelectItem value="TRIMESTRAL">Trimestral</SelectItem>
                    <SelectItem value="ISENTO">Isento</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email"
                value={empresa.email}
                onChange={(e) => setEmpresa((p) => ({ ...p, email: e.target.value }))}
                className="h-12"
                placeholder="geral@flowmatica.pt"
              />
            </div>

            <Button
              className="w-full h-12 text-base mt-2"
              onClick={avancar}
              disabled={!empresa.nome || !empresa.nif}
            >
              Continuar <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Passo 1: Sócios */}
        {passo === 1 && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="font-semibold text-zinc-900">Sócios</h2>
                <p className="text-sm text-zinc-500">Quem são os sócios da empresa?</p>
              </div>
            </div>

            {socios.map((s, i) => (
              <div key={i} className="p-4 bg-zinc-50 rounded-xl space-y-3">
                <p className="text-sm font-medium text-zinc-700">Sócio {i + 1} — {s.quota}%</p>
                <div className="space-y-1">
                  <Label className="text-xs">Nome completo *</Label>
                  <Input
                    value={s.nome}
                    onChange={(e) => setSocios((p) => p.map((x, j) => j === i ? { ...x, nome: e.target.value } : x))}
                    className="h-11"
                    placeholder="Nome do sócio"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">NIF *</Label>
                  <Input
                    value={s.nif}
                    onChange={(e) => setSocios((p) => p.map((x, j) => j === i ? { ...x, nif: e.target.value } : x))}
                    className="h-11"
                    placeholder="NIF pessoal"
                    inputMode="numeric"
                  />
                </div>
              </div>
            ))}

            <Button
              className="w-full h-12 text-base"
              onClick={guardar}
              disabled={saving || socios.some((s) => !s.nome || !s.nif)}
            >
              {saving ? "A configurar..." : "Finalizar Configuração"}
            </Button>
            <button onClick={avancar} className="w-full text-sm text-zinc-400 py-2">
              Ignorar por agora
            </button>
          </div>
        )}

        {/* Passo 2: Pronto */}
        {passo === 2 && (
          <div className="flex flex-col items-center justify-center py-8 space-y-6 animate-in fade-in zoom-in-95 duration-500">
            <div className="w-20 h-20 rounded-3xl bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-bold text-zinc-900">Tudo pronto! 🎉</h2>
              <p className="text-zinc-500 mt-2 text-sm leading-relaxed">
                A tua contabilidade está configurada.<br />
                Começa por capturar uma despesa.
              </p>
            </div>
            <div className="w-full space-y-3">
              <Button className="w-full h-12 text-base" onClick={() => router.push("/despesas/captura")}>
                <Sparkles className="w-4 h-4 mr-2" />
                Capturar primeira despesa
              </Button>
              <Button variant="outline" className="w-full h-11" onClick={() => router.push("/dashboard")}>
                Ir para o Dashboard
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
