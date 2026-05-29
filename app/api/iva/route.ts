import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ano = parseInt(searchParams.get("ano") ?? String(new Date().getFullYear()));

  const periodos = await prisma.periodoIVA.findMany({
    where: { ano },
    orderBy: [{ mes: "asc" }],
  });
  return NextResponse.json(periodos);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const ano = parseInt(body.ano);
  const mes = body.mes ? parseInt(body.mes) : null;

  // Calculate from invoices and expenses
  const inicioMes = mes ? new Date(ano, mes - 1, 1) : new Date(ano, 0, 1);
  const fimMes = mes ? new Date(ano, mes, 0) : new Date(ano, 11, 31);

  const [faturasAgg, despesasAgg] = await Promise.all([
    prisma.fatura.aggregate({
      where: { data: { gte: inicioMes, lte: fimMes }, estado: { not: "ANULADA" } },
      _sum: { ivaTotal: true },
    }),
    prisma.despesa.aggregate({
      where: { data: { gte: inicioMes, lte: fimMes } },
      _sum: { iva: true },
    }),
  ]);

  const ivaLiquidado = faturasAgg._sum.ivaTotal ?? 0;
  const ivaDedutivel = despesasAgg._sum.iva ?? 0;
  const ivaPagar = ivaLiquidado - ivaDedutivel;

  const periodo = await prisma.periodoIVA.upsert({
    where: mes
      ? { id: `${ano}-${mes}` }
      : { id: `${ano}` },
    update: { ivaLiquidado, ivaDedutivel, ivaPagar },
    create: {
      id: mes ? `${ano}-${mes}` : `${ano}`,
      ano,
      mes,
      ivaLiquidado,
      ivaDedutivel,
      ivaPagar,
      estado: "ABERTO",
    },
  });

  return NextResponse.json(periodo);
}
