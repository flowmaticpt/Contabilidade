import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comunicarFaturasAT, type FaturaAT } from "@/lib/at-client";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { ano, mes, teste = true } = body;

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const nif = (empresa as { nif: string; passwordAT?: string | null }).nif;
  const password = (empresa as { passwordAT?: string | null }).passwordAT;

  if (!nif || !password) {
    return NextResponse.json({ error: "Credenciais AT em falta. Vai a Empresa e adiciona a Password do Portal das Finanças." }, { status: 400 });
  }

  const inicio = new Date(ano, mes - 1, 1);
  const fim = new Date(ano, mes, 0);

  const faturas = await prisma.fatura.findMany({
    where: { data: { gte: inicio, lte: fim }, estado: { not: "ANULADA" } },
    include: { cliente: true },
  });

  if (faturas.length === 0) {
    return NextResponse.json({ message: "Nenhuma fatura para comunicar neste período", total: 0 });
  }

  const faturasAT: FaturaAT[] = faturas.map((f) => ({
    numero: f.numero,
    data: f.data.toISOString().slice(0, 10),
    total: f.total,
    ivaTotal: f.ivaTotal,
    clienteNif: (f.cliente as { nif?: string | null } | null)?.nif ?? null,
    tipoDoc: f.tipo === "NOTA_CREDITO" ? "NC" : f.tipo === "FATURA_SIMPLIFICADA" ? "FS" : "FT",
  }));

  const resultado = await comunicarFaturasAT(nif, password, faturasAT, { ano, mes }, teste);

  if (resultado.sucesso) {
    // Mark as communicated
    await prisma.fatura.updateMany({
      where: { id: { in: faturas.map((f) => f.id) } },
      data: { comunicadaAt: true },
    });

    // Mark fiscal obligation as done
    await prisma.obrigacaoFiscal.updateMany({
      where: { tipo: "COMUNICACAO_AT", ano, mes },
      data: { estado: "CONCLUIDA" },
    });

    return NextResponse.json({ sucesso: true, faturasEnviadas: faturas.length, modo: teste ? "TESTE" : "PRODUÇÃO" });
  }

  return NextResponse.json({ sucesso: false, erros: resultado.erros }, { status: 422 });
}
