import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fatura = await prisma.fatura.findUnique({
    where: { id },
    include: { cliente: true, linhas: true },
  });
  if (!fatura) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  return NextResponse.json(fatura);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const fatura = await prisma.fatura.update({
    where: { id },
    data: { estado: body.estado },
  });
  return NextResponse.json(fatura);
}
