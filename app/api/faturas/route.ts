import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarATCUD, tipoDocAT } from "@/lib/atcud";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;

  const [faturas, total] = await Promise.all([
    prisma.fatura.findMany({
      orderBy: { data: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { cliente: true, linhas: true },
    }),
    prisma.fatura.count(),
  ]);

  return NextResponse.json({ faturas, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const ano = new Date(body.data).getFullYear();

  // Número sequencial da fatura
  const count = await prisma.fatura.count();
  const seq = count + 1;
  const numero = `FT ${ano}/${String(seq).padStart(4, "0")}`;

  // Gerar ATCUD automaticamente se a empresa tiver código de validação
  let atcud: string | null = null;
  const empresa = await prisma.empresa.findFirst();
  const e = empresa as { atcudCodigo?: string | null; atcudSerie?: string | null } | null;
  if (e?.atcudCodigo) {
    atcud = gerarATCUD(e.atcudCodigo, seq);
  }

  const fatura = await prisma.fatura.create({
    data: {
      numero,
      atcud,
      tipo: body.tipo ?? "FATURA",
      data: new Date(body.data),
      dataVenc: body.dataVenc ? new Date(body.dataVenc) : null,
      clienteId: body.clienteId ?? null,
      subtotal: body.subtotal,
      ivaTotal: body.ivaTotal,
      total: body.total,
      observacoes: body.observacoes ?? null,
      estado: "EMITIDA",
      linhas: {
        create: body.linhas.map((l: {
          descricao: string; quantidade: number; precoUnit: number;
          taxaIva: number; subtotal: number; iva: number; total: number;
        }) => ({
          descricao: l.descricao, quantidade: l.quantidade, precoUnit: l.precoUnit,
          taxaIva: l.taxaIva, subtotal: l.subtotal, iva: l.iva, total: l.total,
        })),
      },
    },
    include: { linhas: true, cliente: true },
  });

  // Lançamento contabilístico
  await prisma.lancamento.create({
    data: {
      data: new Date(body.data),
      descricao: `${tipoDocAT(body.tipo ?? "FATURA")} ${numero}`,
      contaDb: "211",
      contaCr: "711",
      valor: body.total,
      faturaId: fatura.id,
    },
  });

  return NextResponse.json(fatura, { status: 201 });
}
