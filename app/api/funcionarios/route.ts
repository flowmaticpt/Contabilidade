import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const funcionarios = await prisma.funcionario.findMany({
    where: { ativo: true },
    include: { remuneracoes: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  return NextResponse.json(funcionarios);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const f = await prisma.funcionario.create({
    data: {
      nome: body.nome,
      nif: body.nif,
      niss: body.niss ?? null,
      categoria: body.categoria ?? "GERENTE",
      salarioBase: body.salarioBase,
      taxaIrs: body.taxaIrs ?? 0,
      dataInicio: new Date(body.dataInicio),
    },
  });
  return NextResponse.json(f, { status: 201 });
}
