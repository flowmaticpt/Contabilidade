import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const lancamentos = await prisma.lancamento.findMany({
    orderBy: { data: "desc" },
    take: 200,
  });
  return NextResponse.json(lancamentos);
}
