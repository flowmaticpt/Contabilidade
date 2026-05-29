import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ano = parseInt(searchParams.get("ano") ?? String(new Date().getFullYear()));

  const dados = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const mes = i + 1;
      const inicio = new Date(ano, mes - 1, 1);
      const fim = new Date(ano, mes, 0);

      const [receitasAgg, despesasAgg] = await Promise.all([
        prisma.fatura.aggregate({
          where: { data: { gte: inicio, lte: fim }, estado: { not: "ANULADA" } },
          _sum: { subtotal: true },
        }),
        prisma.despesa.aggregate({
          where: { data: { gte: inicio, lte: fim } },
          _sum: { subtotal: true },
        }),
      ]);

      const receitas = receitasAgg._sum.subtotal ?? 0;
      const despesas = despesasAgg._sum.subtotal ?? 0;
      return { mes, receitas, despesas, resultado: receitas - despesas };
    })
  );

  return NextResponse.json(dados);
}
