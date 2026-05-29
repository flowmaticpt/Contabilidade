import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const data: Record<string, string> = {};
  if (body.passwordAT) data.passwordAT = body.passwordAT;
  if (body.passwordSS) data.passwordSS = body.passwordSS;

  await prisma.empresa.update({ where: { id: empresa.id }, data });
  return NextResponse.json({ ok: true });
}
