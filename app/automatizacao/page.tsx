"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CheckCircle2, Loader2, Send, AlertTriangle, Lock,
  Building2, Shield, Zap, ExternalLink, Eye, EyeOff, Download, Wifi,
} from "lucide-react";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type EstadoAcao = "idle" | "loading" | "ok" | "erro";

interface Empresa {
  nif: string; niss?: string;
  passwordAT?: string; passwordSS?: string;
}

export default function AutomatizacaoPage() {
  const now = new Date();
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [mes, setMes] = useState(String(now.getMonth() + 1));
  const [ano, setAno] = useState(String(now.getFullYear()));
  const [passwordAT, setPasswordAT] = useState("");
  const [passwordSS, setPasswordSS] = useState("");
  const [showAT, setShowAT] = useState(false);
  const [showSS, setShowSS] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [estados, setEstados] = useState<Record<string, EstadoAcao>>({});
  const [mensagens, setMensagens] = useState<Record<string, string>>({});
  const [testando, setTestando] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/empresa").then((r) => r.json()).then((e) => {
      setEmpresa(e);
      if (e?.passwordAT) setPasswordAT("••••••••");
      if (e?.passwordSS) setPasswordSS("••••••••");
    });
  }, []);

  const testarLigacao = async (portal: "AT" | "SS") => {
    setTestando(portal);
    const res = await fetch("/api/automation/testar", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal }),
    });
    const d = await res.json();
    setTestando(null);
    d.ok ? toast.success(d.mensagem) : toast.error(d.mensagem ?? d.erro ?? "Erro");
  };

  const downloadSAFT = () => {
    window.open(`/api/saft?ano=${ano}&mes=${mes}`, "_blank");
    toast.success(`SAF-T de ${MESES[parseInt(mes) - 1]} ${ano} gerado`);
  };

  const guardarCredenciais = async () => {
    setSavingCreds(true);
    const body: Record<string, string> = {};
    if (passwordAT && passwordAT !== "••••••••") body.passwordAT = passwordAT;
    if (passwordSS && passwordSS !== "••••••••") body.passwordSS = passwordSS;
    await fetch("/api/empresa/credenciais", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSavingCreds(false);
    toast.success("Credenciais guardadas de forma segura");
    // Refresh
    const e = await fetch("/api/empresa").then((r) => r.json());
    setEmpresa(e);
    if (e?.passwordAT && passwordAT !== "••••••••") setPasswordAT("••••••••");
    if (e?.passwordSS && passwordSS !== "••••••••") setPasswordSS("••••••••");
  };

  const executar = async (id: string, url: string, body: object, mensagemOk: string) => {
    setEstados((p) => ({ ...p, [id]: "loading" }));
    setMensagens((p) => ({ ...p, [id]: "" }));
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (d.sucesso || res.ok && !d.error) {
        setEstados((p) => ({ ...p, [id]: "ok" }));
        const ref = d.referencia ? ` · Ref: ${d.referencia}` : "";
        setMensagens((p) => ({ ...p, [id]: d.mensagem ?? mensagemOk + ref }));
        toast.success(d.mensagem ?? mensagemOk);
      } else {
        throw new Error(d.error ?? d.erros?.[0] ?? d.mensagem ?? "Erro desconhecido");
      }
    } catch (e: unknown) {
      setEstados((p) => ({ ...p, [id]: "erro" }));
      const msg = e instanceof Error ? e.message : "Erro";
      setMensagens((p) => ({ ...p, [id]: msg }));
      toast.error(msg);
    }
  };

  const params = { ano: parseInt(ano), mes: parseInt(mes) };
  const hasAT = empresa?.passwordAT || (passwordAT && passwordAT !== "••••••••");
  const hasSS = empresa?.passwordSS || (passwordSS && passwordSS !== "••••••••");
  const anoAtual = now.getFullYear();

  const acoes = [
    {
      id: "at-faturas",
      titulo: "Comunicação de Faturas",
      subtitulo: "Portal das Finanças · AT",
      prazo: "Dia 5–9 do mês",
      icone: <Send className="w-5 h-5 text-blue-600" />,
      cor: "bg-blue-100",
      requer: "AT",
      ok: hasAT,
      run: () => executar("at-faturas", "/api/at/comunicar", { ...params, teste: false }, `Faturas de ${MESES[parseInt(mes) - 1]} comunicadas à AT`),
    },
    {
      id: "at-iva",
      titulo: "Declaração Periódica de IVA",
      subtitulo: "Portal das Finanças · AT",
      prazo: "Dia 20 do mês",
      icone: <Zap className="w-5 h-5 text-amber-600" />,
      cor: "bg-amber-100",
      requer: "AT",
      ok: hasAT,
      run: () => executar("at-iva", "/api/automation/at-iva", params, `Declaração IVA de ${MESES[parseInt(mes) - 1]} submetida`),
    },
    {
      id: "saft",
      titulo: "SAF-T — Ficheiro de Auditoria",
      subtitulo: "Portal das Finanças · AT",
      prazo: "Mensal",
      icone: <Download className="w-5 h-5 text-green-600" />,
      cor: "bg-green-100",
      requer: "AT",
      ok: true,
      run: () => { downloadSAFT(); return Promise.resolve(); },
    },
    {
      id: "ss-dmr",
      titulo: "DMR — Declaração Mensal de Remunerações",
      subtitulo: "Segurança Social",
      prazo: "Dia 10 do mês",
      icone: <Building2 className="w-5 h-5 text-purple-600" />,
      cor: "bg-purple-100",
      requer: "SS",
      ok: hasSS,
      run: () => executar("ss-dmr", "/api/automation/ss-dmr", params, `DMR de ${MESES[parseInt(mes) - 1]} submetida na Segurança Social`),
    },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-10 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-5 h-5 text-blue-600" />
          <h1 className="text-2xl font-bold text-zinc-900">Automação Fiscal</h1>
        </div>
        <p className="text-sm text-zinc-500">Submete declarações automaticamente — zero trabalho manual</p>
      </div>

      {/* Credenciais */}
      <Card className={`border-2 ${(hasAT && hasSS) ? "border-green-200 bg-green-50/30" : "border-amber-200 bg-amber-50/20"}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-zinc-600" />
              <CardTitle className="text-sm">Credenciais de Acesso</CardTitle>
            </div>
            {(hasAT && hasSS)
              ? <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-xs"><CheckCircle2 className="w-3 h-3 mr-1" />Configurado</Badge>
              : <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 text-xs"><AlertTriangle className="w-3 h-3 mr-1" />Necessário</Badge>
            }
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-zinc-900 rounded-xl text-xs text-zinc-300 flex gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-zinc-400" />
            <span>As passwords são guardadas localmente no teu Mac. Nunca saem do teu computador.</span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Password · Portal das Finanças (AT)</Label>
                {empresa?.passwordAT && <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Guardada</span>}
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showAT ? "text" : "password"}
                    value={passwordAT}
                    onChange={(e) => setPasswordAT(e.target.value)}
                    className="h-11 pr-9"
                    placeholder="Password do portal das finanças"
                  />
                  <button onClick={() => setShowAT(!showAT)} className="absolute right-3 top-3 text-zinc-400">
                    {showAT ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Password · Segurança Social</Label>
                {empresa?.passwordSS && <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Guardada</span>}
              </div>
              <div className="relative">
                <Input
                  type={showSS ? "text" : "password"}
                  value={passwordSS}
                  onChange={(e) => setPasswordSS(e.target.value)}
                  className="h-11 pr-9"
                  placeholder="Password da Segurança Social"
                />
                <button onClick={() => setShowSS(!showSS)} className="absolute right-3 top-3 text-zinc-400">
                  {showSS ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => testarLigacao("AT")} disabled={testando === "AT" || !hasAT}>
              {testando === "AT" ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Wifi className="w-4 h-4 mr-1" />}Testar AT
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={() => testarLigacao("SS")} disabled={testando === "SS" || !hasSS}>
              {testando === "SS" ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Wifi className="w-4 h-4 mr-1" />}Testar SS
            </Button>
          </div>
          <Button className="w-full" onClick={guardarCredenciais} disabled={savingCreds}>
            {savingCreds ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Lock className="w-4 h-4 mr-2" />}
            {savingCreds ? "A guardar..." : "Guardar Credenciais"}
          </Button>
        </CardContent>
      </Card>

      {/* Período */}
      <div className="flex items-center gap-3 bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
        <p className="text-sm font-medium text-zinc-700 shrink-0">Período:</p>
        <Select value={mes} onValueChange={(v) => v && setMes(v)}>
          <SelectTrigger className="flex-1 h-10"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MESES.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={ano} onValueChange={(v) => v && setAno(v)}>
          <SelectTrigger className="w-24 h-10"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[anoAtual - 1, anoAtual].map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Ações */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">Submeter Automaticamente</h2>
          <span className="text-xs text-zinc-400">{MESES[parseInt(mes) - 1]} {ano}</span>
        </div>

        {acoes.map((acao) => {
          const estado = estados[acao.id] ?? "idle";
          const msg = mensagens[acao.id];
          const isLoading = estado === "loading";

          return (
            <Card key={acao.id} className={`border transition-all ${estado === "ok" ? "border-green-200 bg-green-50/20" : estado === "erro" ? "border-red-200 bg-red-50/20" : "border-zinc-200"}`}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl ${acao.cor} flex items-center justify-center shrink-0`}>
                    {estado === "ok" ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : estado === "erro" ? <AlertTriangle className="w-5 h-5 text-red-600" /> : acao.icone}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-zinc-900 text-sm">{acao.titulo}</p>
                        <p className="text-xs text-zinc-500">{acao.subtitulo} · <span className="font-medium">{acao.prazo}</span></p>
                      </div>
                      {estado === "ok" && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 text-xs shrink-0">Feito ✓</Badge>}
                    </div>

                    {msg && (
                      <p className={`text-xs mt-2 ${estado === "erro" ? "text-red-600" : "text-green-700"}`}>{msg}</p>
                    )}

                    {!acao.ok && (
                      <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Adiciona a password {acao.requer === "AT" ? "do Portal das Finanças" : "da Segurança Social"} acima
                      </p>
                    )}

                    <Button
                      size="sm"
                      className="mt-3 w-full"
                      variant={estado === "ok" ? "outline" : "default"}
                      disabled={isLoading || !acao.ok}
                      onClick={acao.run}
                    >
                      {isLoading ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />A submeter...</>
                      ) : estado === "ok" ? (
                        <><CheckCircle2 className="w-4 h-4 mr-2" />Submetido</>
                      ) : (
                        <><Zap className="w-4 h-4 mr-2" />Submeter Agora</>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {/* Submeter tudo */}
        {(hasAT && hasSS) && (
          <Button
            size="lg"
            className="w-full h-14 text-base rounded-2xl shadow-lg shadow-blue-100 bg-gradient-to-r from-blue-600 to-blue-700"
            onClick={async () => {
              for (const acao of acoes) {
                if (acao.ok && estados[acao.id] !== "ok") await acao.run();
              }
            }}
          >
            <Zap className="w-5 h-5 mr-2" />
            Submeter Tudo de Uma Vez
          </Button>
        )}
      </div>

      {/* Portais */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Portal das Finanças", url: "https://www.portaldasfinancas.gov.pt" },
          { label: "Segurança Social", url: "https://app.seg-social.pt" },
        ].map(({ label, url }) => (
          <button key={url} onClick={() => window.open(url, "_blank")}
            className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors text-left">
            <span className="text-xs text-zinc-700 font-medium">{label}</span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
          </button>
        ))}
      </div>
    </div>
  );
}
