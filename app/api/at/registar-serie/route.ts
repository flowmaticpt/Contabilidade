// Regista uma série de documentos na AT e obtém o código de validação para ATCUD
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registarSerieAT } from "@/lib/at-client";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { serie, tipoDoc = "FT", teste = false } = body;

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  const e = empresa as { nif: string; passwordAT?: string | null };
  if (!e.passwordAT) {
    return NextResponse.json({
      error: "Password do Portal das Finanças em falta. Vai a Empresa → Automação Fiscal.",
    }, { status: 400 });
  }

  const resultado = await registarSerieAT(e.nif, e.passwordAT, serie, tipoDoc, teste);

  if (resultado.sucesso && resultado.codigoValidacao) {
    // Guarda o código de validação na empresa
    await prisma.empresa.update({
      where: { id: empresa.id },
      data: {
        atcudSerie: serie,
        atcudCodigo: resultado.codigoValidacao,
      },
    });

    return NextResponse.json({
      sucesso: true,
      serie,
      codigoValidacao: resultado.codigoValidacao,
      exemplo: `${resultado.codigoValidacao}-1`,
      mensagem: `Série ${serie} registada com sucesso. ATCUD: ${resultado.codigoValidacao}-{N}`,
    });
  }

  // Se a API AT falhar (sem credenciais ou em teste), permite definir manualmente
  if (body.codigoManual) {
    await prisma.empresa.update({
      where: { id: empresa.id },
      data: { atcudSerie: serie, atcudCodigo: body.codigoManual },
    });
    return NextResponse.json({
      sucesso: true,
      serie,
      codigoValidacao: body.codigoManual,
      mensagem: "Código de validação guardado manualmente.",
    });
  }

  return NextResponse.json({ sucesso: false, erro: resultado.erro }, { status: 422 });
}
