import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarXMLDMR, gerarCSVDMR } from "@/lib/ss-dmr";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { ano, mes, formato = "xml" } = body;

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const remuneracoes = await prisma.remuneracao.findMany({
    where: { ano, mes },
    include: { funcionario: true },
  });

  if (remuneracoes.length === 0) {
    return NextResponse.json({ error: "Nenhuma remuneração processada para este período" }, { status: 400 });
  }

  const nissEntidade = (empresa as { niss?: string | null }).niss ?? "";
  const nifEntidade = empresa.nif;

  const dados = remuneracoes.map((r) => ({
    niss: r.funcionario.niss ?? "",
    nome: r.funcionario.nome,
    salarioBruto: r.salarioBase + r.subsidios,
    descontoSS: r.descontoSsEmp,
    remuneracaoBase: r.salarioBase,
    diasTrabalhados: 30,
    codigoCategoria: r.funcionario.categoria === "GERENTE" ? "02" : "01",
  }));

  if (formato === "csv") {
    const csv = gerarCSVDMR(nissEntidade, { ano, mes }, dados);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv;charset=UTF-8",
        "Content-Disposition": `attachment; filename="DMR_${ano}${String(mes).padStart(2, "0")}.csv"`,
      },
    });
  }

  const xml = gerarXMLDMR(nissEntidade, nifEntidade, { ano, mes }, dados);

  // Mark DMR obligation as done
  await prisma.obrigacaoFiscal.updateMany({
    where: { tipo: "DMR", ano, mes },
    data: { estado: "CONCLUIDA" },
  });

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml;charset=UTF-8",
      "Content-Disposition": `attachment; filename="DMR_${ano}${String(mes).padStart(2, "0")}.xml"`,
    },
  });
}
