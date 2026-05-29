import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { mes, ano } = await req.json();
  const inicio = new Date(ano, mes - 1, 1);
  const fim = new Date(ano, mes, 0);

  const [f, d] = await Promise.all([
    prisma.fatura.aggregate({ where: { data: { gte: inicio, lte: fim }, estado: { not: "ANULADA" } }, _sum: { ivaTotal: true } }),
    prisma.despesa.aggregate({ where: { data: { gte: inicio, lte: fim } }, _sum: { iva: true } }),
  ]);

  const ivaLiquidado = f._sum.ivaTotal ?? 0;
  const ivaDedutivel = d._sum.iva ?? 0;
  return NextResponse.json({ ivaLiquidado, ivaDedutivel, ivaPagar: ivaLiquidado - ivaDedutivel });
}
