import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const now = new Date();
  const ano = now.getFullYear();
  const mes = now.getMonth() + 1;
  const inicioMes = new Date(ano, mes - 1, 1);
  const fimMes = new Date(ano, mes, 0);

  const [
    totalFaturado,
    totalDespesas,
    faturasEmAtraso,
    obrigacoesPendentes,
    ultimasFaturas,
    proximasObrigacoes,
  ] = await Promise.all([
    prisma.fatura.aggregate({
      where: { data: { gte: inicioMes, lte: fimMes }, estado: { not: "ANULADA" } },
      _sum: { total: true },
    }),
    prisma.despesa.aggregate({
      where: { data: { gte: inicioMes, lte: fimMes } },
      _sum: { total: true },
    }),
    prisma.fatura.count({
      where: { estado: "EMITIDA", dataVenc: { lt: now } },
    }),
    prisma.obrigacaoFiscal.count({
      where: { estado: "PENDENTE", prazo: { gte: now } },
    }),
    prisma.fatura.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { cliente: true },
    }),
    prisma.obrigacaoFiscal.findMany({
      where: { estado: "PENDENTE", prazo: { gte: now } },
      orderBy: { prazo: "asc" },
      take: 5,
    }),
  ]);

  const receitas = totalFaturado._sum.total ?? 0;
  const despesas = totalDespesas._sum.total ?? 0;

  return NextResponse.json({
    receitas,
    despesas,
    resultado: receitas - despesas,
    faturasEmAtraso,
    obrigacoesPendentes,
    ultimasFaturas,
    proximasObrigacoes,
  });
}
