import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SS_EMP = 0.11;
const SS_ENT = 0.2375;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ano = searchParams.get("ano") ? parseInt(searchParams.get("ano")!) : new Date().getFullYear();

  const remuneracoes = await prisma.remuneracao.findMany({
    where: { ano },
    include: { funcionario: true },
    orderBy: [{ mes: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(remuneracoes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const salarioBase = parseFloat(body.salarioBase);
  const subsidios = parseFloat(body.subsidios ?? "0");
  const bruto = salarioBase + subsidios;
  const taxaIrs = parseFloat(body.taxaIrs ?? "0") / 100;

  const descontoSsEmp = bruto * SS_EMP;
  const descontosIrs = (bruto - descontoSsEmp) * taxaIrs;
  const contribSsEnt = bruto * SS_ENT;
  const liquido = bruto - descontoSsEmp - descontosIrs;

  const rem = await prisma.remuneracao.create({
    data: {
      funcionarioId: body.funcionarioId,
      mes: parseInt(body.mes),
      ano: parseInt(body.ano),
      salarioBase,
      subsidios,
      descontosIrs,
      descontoSsEmp,
      contribSsEnt,
      liquido,
      estado: "PROCESSADO",
    },
    include: { funcionario: true },
  });

  // accounting entries
  await prisma.lancamento.createMany({
    data: [
      { data: new Date(), descricao: `Salário ${rem.funcionario.nome} ${body.mes}/${body.ano}`, contaDb: "63", contaCr: "231", valor: bruto },
      { data: new Date(), descricao: `SS entidade ${rem.funcionario.nome}`, contaDb: "635", contaCr: "245", valor: contribSsEnt },
    ],
  });

  return NextResponse.json(rem, { status: 201 });
}
