import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { submeterDeclaracaoIVA } from "@/lib/automation/at-automator";

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const { ano, mes } = await req.json();

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const e = empresa as { nif: string; passwordAT?: string | null; regimeIva: string };
  if (!e.passwordAT) {
    return NextResponse.json({ error: "Password do Portal das Finanças em falta." }, { status: 400 });
  }

  const inicio = new Date(ano, mes - 1, 1);
  const fim = new Date(ano, mes, 0);

  const [faturasAgg, despesasAgg] = await Promise.all([
    prisma.fatura.aggregate({ where: { data: { gte: inicio, lte: fim }, estado: { not: "ANULADA" } }, _sum: { ivaTotal: true } }),
    prisma.despesa.aggregate({ where: { data: { gte: inicio, lte: fim } }, _sum: { iva: true } }),
  ]);

  const ivaLiquidado = faturasAgg._sum.ivaTotal ?? 0;
  const ivaDedutivel = despesasAgg._sum.iva ?? 0;
  const ivaPagar = ivaLiquidado - ivaDedutivel;

  const resultado = await submeterDeclaracaoIVA(e.nif, e.passwordAT, {
    ano, mes, ivaLiquidado, ivaDedutivel, ivaPagar,
    regimeIva: e.regimeIva,
  });

  if (resultado.sucesso) {
    await prisma.periodoIVA.upsert({
      where: { id: `${ano}-${mes}` },
      update: { ivaLiquidado, ivaDedutivel, ivaPagar, estado: "SUBMETIDO", dataSubmit: new Date() },
      create: { id: `${ano}-${mes}`, ano, mes, ivaLiquidado, ivaDedutivel, ivaPagar, estado: "SUBMETIDO", dataSubmit: new Date() },
    });

    await prisma.obrigacaoFiscal.updateMany({
      where: { tipo: "IVA_MENSAL", ano, mes },
      data: { estado: "CONCLUIDA" },
    });
  }

  return NextResponse.json({
    sucesso: resultado.sucesso,
    mensagem: resultado.mensagem,
    referencia: resultado.referencia,
    dados: { ivaLiquidado, ivaDedutivel, ivaPagar },
  });
}
