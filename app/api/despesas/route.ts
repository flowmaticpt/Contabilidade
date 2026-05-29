import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;

  const [despesas, total] = await Promise.all([
    prisma.despesa.findMany({
      orderBy: { data: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { fornecedor: true },
    }),
    prisma.despesa.count(),
  ]);

  return NextResponse.json({ despesas, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const despesa = await prisma.despesa.create({
    data: {
      data: new Date(body.data),
      descricao: body.descricao,
      categoria: body.categoria,
      contaSnc: body.contaSnc ?? null,
      fornecedorId: body.fornecedorId ?? null,
      subtotal: body.subtotal,
      iva: body.iva ?? 0,
      total: body.total,
      documento: body.documento ?? null,
      estado: "PENDENTE",
    },
  });

  // accounting entry
  await prisma.lancamento.create({
    data: {
      data: new Date(body.data),
      descricao: body.descricao,
      contaDb: body.contaSnc ?? "62",
      contaCr: "221",  // fornecedores
      valor: body.total,
      despesaId: despesa.id,
    },
  });

  return NextResponse.json(despesa, { status: 201 });
}
