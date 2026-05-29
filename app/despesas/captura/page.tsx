"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Camera, Upload, Loader2, CheckCircle2, ArrowLeft,
  RotateCcw, Sparkles, Edit3, ChevronDown,
} from "lucide-react";
import Link from "next/link";

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

const CATEGORIAS = [
  { value: "FORNECEDORES", label: "Fornecedores / Serviços", conta: "62" },
  { value: "DESLOCACOES", label: "Refeições / Deslocações", conta: "625" },
  { value: "SOFTWARE", label: "Software / Licenças", conta: "621" },
  { value: "COMUNICACOES", label: "Comunicações", conta: "622" },
  { value: "MARKETING", label: "Marketing", conta: "623" },
  { value: "RENDA", label: "Rendas", conta: "626" },
  { value: "SEGUROS", label: "Seguros", conta: "637" },
  { value: "PESSOAL", label: "Pessoal", conta: "63" },
  { value: "OUTRAS", label: "Outras Despesas", conta: "629" },
];

interface Dados {
  fornecedor: string; nif_fornecedor: string; data: string;
  descricao: string; subtotal: number; taxaIva: number; iva: number;
  total: number; documento: string; categoria: string;
}

type Estado = "inicial" | "preview" | "processando" | "confirmacao" | "guardado";

export default function CapturaPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<Estado>("inicial");
  const [preview, setPreview] = useState("");
  const [base64, setBase64] = useState("");
  const [mime, setMime] = useState("image/jpeg");
  const [dados, setDados] = useState<Dados>({
    fornecedor: "", nif_fornecedor: "", data: new Date().toISOString().slice(0, 10),
    descricao: "", subtotal: 0, taxaIva: 23, iva: 0, total: 0, documento: "", categoria: "OUTRAS",
  });
  const [guardando, setGuardando] = useState(false);
  const [showDetalhes, setShowDetalhes] = useState(false);

  const handleFile = (file: File) => {
    if (!file) return;
    setMime(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreview(result);
      setBase64(result.split(",")[1]);
      setEstado("preview");
    };
    reader.readAsDataURL(file);
  };

  const processar = async () => {
    setEstado("processando");
    try {
      const res = await fetch("/api/recibos/processar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagem: base64, mimeType: mime }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Erro ao processar");
      }
      setDados(await res.json());
      setEstado("confirmacao");
      toast.success("Dados extraídos com sucesso!");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erro ao processar imagem");
      setEstado("preview");
    }
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      const cat = CATEGORIAS.find((c) => c.value === dados.categoria);
      const res = await fetch("/api/despesas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: dados.data,
          descricao: dados.descricao || dados.fornecedor,
          categoria: dados.categoria,
          contaSnc: cat?.conta ?? "629",
          subtotal: dados.subtotal,
          iva: dados.iva,
          total: dados.total,
          documento: dados.documento || null,
        }),
      });
      if (!res.ok) throw new Error("Erro ao guardar");
      setEstado("guardado");
      toast.success("Despesa registada!");
      setTimeout(() => router.push("/despesas"), 1200);
    } catch {
      toast.error("Erro ao guardar despesa");
    } finally {
      setGuardando(false);
    }
  };

  const upd = (f: keyof Dados, v: string | number) => {
    setDados((p) => {
      const n = { ...p, [f]: v };
      if (f === "subtotal" || f === "taxaIva") {
        const sub = f === "subtotal" ? Number(v) : p.subtotal;
        const taxa = f === "taxaIva" ? Number(v) : p.taxaIva;
        n.iva = Math.round(sub * (taxa / 100) * 100) / 100;
        n.total = Math.round((sub + n.iva) * 100) / 100;
      }
      return n;
    });
  };

  // ── Estado Inicial ──────────────────────────────
  if (estado === "inicial") return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-zinc-900 to-zinc-800">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-12 pb-6">
        <Link href="/dashboard">
          <button className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
            <ArrowLeft className="w-4 h-4 text-white" />
          </button>
        </Link>
        <div>
          <h1 className="text-lg font-semibold text-white">Capturar Despesa</h1>
          <p className="text-xs text-zinc-400">Foto → AI extrai → regista automático</p>
        </div>
      </div>

      {/* Camera preview area */}
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-xs">
          <div className="aspect-[3/4] rounded-3xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-white/10 flex items-center justify-center">
              <Camera className="w-10 h-10 text-white/60" />
            </div>
            <p className="text-white/60 text-sm text-center px-6">
              Coloca a fatura aqui dentro<br />e tira uma foto
            </p>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="px-6 pb-8 space-y-3">
        <button
          className="w-full h-16 rounded-2xl bg-blue-600 flex items-center justify-center gap-3 text-white font-semibold text-base shadow-xl shadow-blue-900/50 active:scale-95 transition-transform"
          onClick={() => { if (inputRef.current) { inputRef.current.setAttribute("capture", "environment"); inputRef.current.click(); } }}
        >
          <Camera className="w-6 h-6" />
          Tirar Foto
        </button>
        <button
          className="w-full h-12 rounded-2xl bg-white/10 flex items-center justify-center gap-2 text-white/80 text-sm active:scale-95 transition-transform"
          onClick={() => { if (inputRef.current) { inputRef.current.removeAttribute("capture"); inputRef.current.click(); } }}
        >
          <Upload className="w-4 h-4" />
          Carregar da galeria
        </button>
        <input ref={inputRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
      </div>
    </div>
  );

  // ── Preview ──────────────────────────────
  if (estado === "preview") return (
    <div className="min-h-screen flex flex-col bg-zinc-900">
      <div className="flex-1 relative">
        <img src={preview} alt="Fatura" className="w-full h-full object-cover" style={{ maxHeight: "70vh" }} />
        <button
          onClick={() => setEstado("inicial")}
          className="absolute top-4 left-4 w-10 h-10 rounded-xl bg-black/50 backdrop-blur flex items-center justify-center"
        >
          <RotateCcw className="w-4 h-4 text-white" />
        </button>
      </div>
      <div className="px-6 pb-8 pt-4 space-y-3">
        <button
          className="w-full h-14 rounded-2xl bg-blue-600 flex items-center justify-center gap-2 text-white font-semibold shadow-xl active:scale-95 transition-transform"
          onClick={processar}
        >
          <Sparkles className="w-5 h-5" />
          Processar com AI
        </button>
        <button onClick={() => setEstado("inicial")} className="w-full py-3 text-zinc-400 text-sm">
          Tirar nova foto
        </button>
      </div>
    </div>
  );

  // ── Processando ──────────────────────────────
  if (estado === "processando") return (
    <div className="min-h-screen flex flex-col bg-zinc-900">
      <div className="flex-1 relative overflow-hidden">
        <img src={preview} alt="Fatura" className="w-full h-full object-cover opacity-40" style={{ maxHeight: "70vh" }} />
        {/* Scanning animation */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6">
          <div className="w-20 h-20 rounded-3xl bg-blue-600/90 flex items-center justify-center shadow-2xl">
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-white font-semibold text-lg">A analisar...</p>
            <p className="text-zinc-400 text-sm mt-1">Claude está a ler a fatura</p>
          </div>
        </div>
        {/* Scan line animation */}
        <div className="absolute inset-x-8 top-0 h-1 bg-blue-400/60 rounded-full animate-bounce" style={{ animationDuration: "1.5s" }} />
      </div>
      <div className="h-32 bg-zinc-900" />
    </div>
  );

  // ── Confirmação ──────────────────────────────
  if (estado === "confirmacao") return (
    <div className="min-h-screen bg-zinc-50">
      {/* Top: image thumbnail + success badge */}
      <div className="bg-zinc-900 px-4 pt-12 pb-6">
        <Link href="/dashboard">
          <button className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center mb-4">
            <ArrowLeft className="w-4 h-4 text-white" />
          </button>
        </Link>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/20 shrink-0">
            <img src={preview} alt="Fatura" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-green-400 text-sm font-medium">AI extraiu os dados</span>
            </div>
            <p className="text-white font-semibold truncate">{dados.fornecedor || "Fornecedor"}</p>
            <p className="text-zinc-400 text-sm">{dados.data}</p>
          </div>
          <p className="text-white font-bold text-xl shrink-0">{eur(dados.total)}</p>
        </div>
      </div>

      {/* Main card */}
      <div className="px-4 -mt-2 space-y-3 pb-6">
        {/* Totals highlight */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-medium text-zinc-700">Resumo</span>
            <span className="text-xs text-zinc-400">confirma os valores</span>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">Subtotal</span>
              <div className="flex items-center gap-2">
                <Input
                  type="number" step="0.01" value={dados.subtotal}
                  onChange={(e) => upd("subtotal", parseFloat(e.target.value) || 0)}
                  className="w-28 h-7 text-right text-sm border-zinc-200"
                />
              </div>
            </div>
            <div className="flex justify-between text-sm items-center">
              <span className="text-zinc-500">IVA</span>
              <div className="flex items-center gap-2">
                <Select value={String(dados.taxaIva)} onValueChange={(v) => v && upd("taxaIva", parseInt(v))}>
                  <SelectTrigger className="w-20 h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0%</SelectItem>
                    <SelectItem value="6">6%</SelectItem>
                    <SelectItem value="13">13%</SelectItem>
                    <SelectItem value="23">23%</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-zinc-700 w-20 text-right text-sm">{eur(dados.iva)}</span>
              </div>
            </div>
            <div className="flex justify-between font-bold text-base border-t border-zinc-100 pt-2 mt-1">
              <span>Total</span>
              <span className="text-blue-600">{eur(dados.total)}</span>
            </div>
          </div>
        </div>

        {/* Category */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100">
          <Label className="text-sm font-medium text-zinc-700 mb-2 block">Categoria</Label>
          <Select value={dados.categoria} onValueChange={(v) => v && upd("categoria", v)}>
            <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIAS.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Detalhes expandíveis */}
        <button
          className="w-full bg-white rounded-2xl p-4 shadow-sm border border-zinc-100 flex items-center justify-between text-left"
          onClick={() => setShowDetalhes(!showDetalhes)}
        >
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-zinc-400" />
            <span className="text-sm font-medium text-zinc-700">Editar detalhes</span>
          </div>
          <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${showDetalhes ? "rotate-180" : ""}`} />
        </button>

        {showDetalhes && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-zinc-100 space-y-3">
            <div className="space-y-1">
              <Label className="text-xs text-zinc-500">Fornecedor</Label>
              <Input value={dados.fornecedor} onChange={(e) => upd("fornecedor", e.target.value)} className="h-10" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-zinc-500">Descrição</Label>
              <Input value={dados.descricao} onChange={(e) => upd("descricao", e.target.value)} className="h-10" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-zinc-500">Data</Label>
                <Input type="date" value={dados.data} onChange={(e) => upd("data", e.target.value)} className="h-10" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-zinc-500">Nº Documento</Label>
                <Input value={dados.documento} onChange={(e) => upd("documento", e.target.value)} className="h-10" placeholder="FT 2026/..." />
              </div>
            </div>
          </div>
        )}

        {/* CTA */}
        <Button
          className="w-full h-14 text-base rounded-2xl shadow-lg shadow-blue-100 mt-2"
          onClick={guardar}
          disabled={guardando}
        >
          {guardando
            ? <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            : <CheckCircle2 className="w-5 h-5 mr-2" />
          }
          {guardando ? "A registar..." : "Registar Despesa"}
        </Button>
        <button onClick={() => setEstado("inicial")} className="w-full py-2 text-zinc-400 text-sm">
          Tirar nova foto
        </button>
      </div>
    </div>
  );

  // ── Guardado ──────────────────────────────
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
      <div className="w-24 h-24 rounded-3xl bg-green-100 flex items-center justify-center mb-6">
        <CheckCircle2 className="w-12 h-12 text-green-600" />
      </div>
      <h2 className="text-2xl font-bold text-zinc-900">Registado!</h2>
      <p className="text-zinc-500 mt-2 text-center">A despesa foi adicionada à contabilidade automaticamente.</p>
    </div>
  );
}
