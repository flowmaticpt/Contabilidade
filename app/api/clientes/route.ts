import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const clientes = await prisma.cliente.findMany({ orderBy: { nome: "asc" } });
  return NextResponse.json(clientes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const cliente = await prisma.cliente.create({
    data: {
      nome: body.nome,
      nif: body.nif ?? null,
      morada: body.morada ?? null,
      email: body.email ?? null,
      telefone: body.telefone ?? null,
    },
  });
  return NextResponse.json(cliente, { status: 201 });
}
