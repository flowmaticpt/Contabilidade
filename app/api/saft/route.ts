import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarSAFT } from "@/lib/saft";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ano = parseInt(searchParams.get("ano") ?? String(new Date().getFullYear()));
  const mes = searchParams.get("mes") ? parseInt(searchParams.get("mes")!) : undefined;

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const inicio = new Date(ano, (mes ?? 1) - 1, 1);
  const fim = mes ? new Date(ano, mes, 0) : new Date(ano, 11, 31);

  const [faturas, clientes] = await Promise.all([
    prisma.fatura.findMany({
      where: { data: { gte: inicio, lte: fim }, estado: { not: "ANULADA" } },
      include: { cliente: true, linhas: true },
      orderBy: { data: "asc" },
    }),
    prisma.cliente.findMany(),
  ]);

  const xml = gerarSAFT({
    empresa: {
      nome: empresa.nome, nif: empresa.nif,
      morada: empresa.morada ?? undefined,
      cae: empresa.cae ?? undefined,
      codigoPostal: empresa.codigoPostal ?? undefined,
      localidade: empresa.localidade ?? undefined,
    },
    periodo: { ano, mes },
    faturas: faturas.map((f) => ({
      id: f.id, numero: f.numero, tipo: f.tipo, data: f.data,
      total: f.total, ivaTotal: f.ivaTotal, subtotal: f.subtotal,
      cliente: f.cliente,
      linhas: f.linhas,
    })),
    clientes: clientes.map((c) => ({ id: c.id, nome: c.nome, nif: c.nif })),
  });

  const filename = mes
    ? `SAFT_${empresa.nif}_${ano}${String(mes).padStart(2, "0")}.xml`
    : `SAFT_${empresa.nif}_${ano}.xml`;

  // Mark obligation as done
  if (mes) {
    await prisma.obrigacaoFiscal.updateMany({
      where: { tipo: "COMUNICACAO_AT", ano, mes },
      data: { estado: "CONCLUIDA" },
    });
  }

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml;charset=UTF-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
