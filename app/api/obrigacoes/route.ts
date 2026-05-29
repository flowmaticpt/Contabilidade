import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// 2026 fiscal calendar deadlines
const OBRIGACOES_2026 = [
  // Comunicação AT
  { tipo: "COMUNICACAO_AT", mes: 1, dia: 9, descricao: "Comunicação faturas dez 2025 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 2, dia: 5, descricao: "Comunicação faturas jan 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 3, dia: 5, descricao: "Comunicação faturas fev 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 4, dia: 6, descricao: "Comunicação faturas mar 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 5, dia: 5, descricao: "Comunicação faturas abr 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 6, dia: 5, descricao: "Comunicação faturas mai 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 7, dia: 6, descricao: "Comunicação faturas jun 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 9, dia: 7, descricao: "Comunicação faturas ago 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 10, dia: 6, descricao: "Comunicação faturas set 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 11, dia: 5, descricao: "Comunicação faturas out 2026 à AT" },
  { tipo: "COMUNICACAO_AT", mes: 12, dia: 7, descricao: "Comunicação faturas nov 2026 à AT" },
  // DMR (dia 10 de cada mês)
  ...Array.from({ length: 12 }, (_, i) => ({
    tipo: "DMR",
    mes: i + 1,
    dia: 10,
    descricao: `DMR Segurança Social - ${new Date(2026, i).toLocaleString("pt-PT", { month: "long" })}`,
  })),
  // IVA Mensal (dia 20 do mês seguinte - trimestral exemplo)
  { tipo: "IVA_MENSAL", mes: 2, dia: 20, descricao: "Declaração IVA jan 2026" },
  { tipo: "IVA_MENSAL", mes: 3, dia: 20, descricao: "Declaração IVA fev 2026" },
  { tipo: "IVA_MENSAL", mes: 4, dia: 20, descricao: "Declaração IVA mar 2026" },
  { tipo: "IVA_MENSAL", mes: 5, dia: 20, descricao: "Declaração IVA abr 2026" },
  { tipo: "IVA_MENSAL", mes: 6, dia: 20, descricao: "Declaração IVA mai 2026" },
  { tipo: "IVA_MENSAL", mes: 7, dia: 20, descricao: "Declaração IVA jun 2026" },
  { tipo: "IVA_MENSAL", mes: 8, dia: 20, descricao: "Declaração IVA jul 2026" },
  { tipo: "IVA_MENSAL", mes: 9, dia: 20, descricao: "Declaração IVA ago 2026" },
  { tipo: "IVA_MENSAL", mes: 10, dia: 20, descricao: "Declaração IVA set 2026" },
  { tipo: "IVA_MENSAL", mes: 11, dia: 20, descricao: "Declaração IVA out 2026" },
  { tipo: "IVA_MENSAL", mes: 12, dia: 20, descricao: "Declaração IVA nov 2026" },
  // IRC / Modelo 22
  { tipo: "MODELO22", mes: 5, dia: 31, descricao: "Modelo 22 IRC 2025" },
  // IES
  { tipo: "IES", mes: 7, dia: 15, descricao: "IES / Declaração Anual 2025" },
  // Pagamentos por conta IRC
  { tipo: "PAG_CONTA_IRC", mes: 7, dia: 31, descricao: "1.º Pagamento por Conta IRC" },
  { tipo: "PAG_CONTA_IRC", mes: 9, dia: 30, descricao: "2.º Pagamento por Conta IRC" },
  { tipo: "PAG_CONTA_IRC", mes: 12, dia: 15, descricao: "3.º Pagamento por Conta IRC" },
  // Retenções IRS (dia 20)
  ...Array.from({ length: 12 }, (_, i) => ({
    tipo: "RETENCOES_IRS",
    mes: i + 1,
    dia: 20,
    descricao: `Pagamento Retenções IRS - ${new Date(2026, i).toLocaleString("pt-PT", { month: "long" })}`,
  })),
];

export async function GET() {
  const obrigacoes = await prisma.obrigacaoFiscal.findMany({
    orderBy: { prazo: "asc" },
  });
  return NextResponse.json(obrigacoes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (body.seed) {
    // Seed 2026 calendar
    const existing = await prisma.obrigacaoFiscal.count({ where: { ano: 2026 } });
    if (existing > 0) return NextResponse.json({ message: "Already seeded" });

    await prisma.obrigacaoFiscal.createMany({
      data: OBRIGACOES_2026.map((o) => ({
        tipo: o.tipo,
        descricao: o.descricao,
        prazo: new Date(2026, (o.mes ?? 1) - 1, (o as { dia: number }).dia),
        estado: "PENDENTE",
        ano: 2026,
        mes: o.mes,
      })),
    });
    return NextResponse.json({ message: "Seeded" });
  }

  const ob = await prisma.obrigacaoFiscal.create({
    data: {
      tipo: body.tipo,
      descricao: body.descricao,
      prazo: new Date(body.prazo),
      estado: "PENDENTE",
      ano: body.ano,
      mes: body.mes ?? null,
    },
  });
  return NextResponse.json(ob, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const ob = await prisma.obrigacaoFiscal.update({
    where: { id: body.id },
    data: { estado: body.estado, notas: body.notas ?? undefined },
  });
  return NextResponse.json(ob);
}
