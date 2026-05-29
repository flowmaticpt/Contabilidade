import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarXMLDMR } from "@/lib/ss-dmr";
import { submeterDMRAutomatico } from "@/lib/automation/ss-automator";

export const maxDuration = 120; // 2 minutos para o browser

export async function POST(req: NextRequest) {
  const { ano, mes } = await req.json();

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const e = empresa as { nif: string; niss?: string | null; passwordSS?: string | null };
  if (!e.passwordSS) {
    return NextResponse.json({ error: "Password da Segurança Social em falta. Vai a Empresa → Credenciais." }, { status: 400 });
  }

  const remuneracoes = await prisma.remuneracao.findMany({
    where: { ano, mes },
    include: { funcionario: true },
  });

  if (remuneracoes.length === 0) {
    return NextResponse.json({ error: "Nenhuma remuneração processada para este período" }, { status: 400 });
  }

  const dados = remuneracoes.map((r) => ({
    niss: r.funcionario.niss ?? "",
    nome: r.funcionario.nome,
    salarioBruto: r.salarioBase + r.subsidios,
    descontoSS: r.descontoSsEmp,
    remuneracaoBase: r.salarioBase,
    diasTrabalhados: 30,
    codigoCategoria: r.funcionario.categoria === "GERENTE" ? "02" : "01",
  }));

  const xml = gerarXMLDMR(e.niss ?? "", e.nif, { ano, mes }, dados);

  const resultado = await submeterDMRAutomatico(e.nif, e.passwordSS, xml, { ano, mes });

  if (resultado.sucesso) {
    await prisma.obrigacaoFiscal.updateMany({
      where: { tipo: "DMR", ano, mes },
      data: { estado: "CONCLUIDA" },
    });
  }

  return NextResponse.json({
    sucesso: resultado.sucesso,
    mensagem: resultado.mensagem,
    referencia: resultado.referencia,
  });
}
