import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const empresa = await prisma.empresa.findFirst({ include: { socios: true } });
  return NextResponse.json(empresa);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const existing = await prisma.empresa.findFirst();
  if (existing) {
    const empresa = await prisma.empresa.update({
      where: { id: existing.id },
      data: {
        nome: body.nome,
        nif: body.nif,
        niss: body.niss ?? null,
        morada: body.morada ?? null,
        codigoPostal: body.codigoPostal ?? null,
        localidade: body.localidade ?? null,
        cae: body.cae ?? null,
        regimeIva: body.regimeIva ?? "MENSAL",
        email: body.email ?? null,
        telefone: body.telefone ?? null,
        iban: body.iban ?? null,
        capital: body.capital ? parseFloat(body.capital) : null,
      },
      include: { socios: true },
    });
    return NextResponse.json(empresa);
  }

  const empresa = await prisma.empresa.create({
    data: {
      nome: body.nome,
      nif: body.nif,
      niss: body.niss ?? null,
      morada: body.morada ?? null,
      codigoPostal: body.codigoPostal ?? null,
      localidade: body.localidade ?? null,
      cae: body.cae ?? null,
      regimeIva: body.regimeIva ?? "MENSAL",
      email: body.email ?? null,
      telefone: body.telefone ?? null,
      iban: body.iban ?? null,
      capital: body.capital ? parseFloat(body.capital) : null,
      socios: {
        create: (body.socios ?? []).map((s: { nome: string; nif: string; niss?: string; quota: number; email?: string }) => ({
          nome: s.nome,
          nif: s.nif,
          niss: s.niss ?? null,
          quota: s.quota,
          email: s.email ?? null,
          gerente: true,
        })),
      },
    },
    include: { socios: true },
  });
  return NextResponse.json(empresa, { status: 201 });
}
