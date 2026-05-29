import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { gerarHTMLFatura } from "@/lib/pdf/fatura-template";
import { gerarStringQR, gerarQRCodeBase64, agruparIVAPorTaxa, tipoDocAT } from "@/lib/atcud";
import { chromium } from "playwright";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [fatura, empresa] = await Promise.all([
    prisma.fatura.findUnique({ where: { id }, include: { cliente: true, linhas: true } }),
    prisma.empresa.findFirst(),
  ]);

  if (!fatura) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  if (!empresa) return NextResponse.json({ error: "Empresa não configurada" }, { status: 400 });

  // Gerar QR Code se tiver ATCUD
  let qrCodeBase64: string | undefined;
  if (fatura.atcud) {
    const ivaGrupos = agruparIVAPorTaxa(fatura.linhas);
    const stringQR = gerarStringQR({
      nifEmitente: empresa.nif,
      nifAdquirente: (fatura.cliente as { nif?: string | null } | null)?.nif,
      tipoDoc: tipoDocAT(fatura.tipo),
      estadoDoc: fatura.estado === "ANULADA" ? "A" : "N",
      data: fatura.data,
      idUnico: fatura.numero,
      atcud: fatura.atcud,
      ...ivaGrupos,
      totalImposto: fatura.ivaTotal,
      totalDoc: fatura.total,
    });
    qrCodeBase64 = await gerarQRCodeBase64(stringQR);
  }

  const html = gerarHTMLFatura({
    numero: fatura.numero,
    tipo: fatura.tipo,
    data: fatura.data.toISOString(),
    atcud: fatura.atcud ?? undefined,
    qrCode: qrCodeBase64,
    empresa: {
      nome: empresa.nome, nif: empresa.nif,
      morada: empresa.morada ?? undefined,
      codigoPostal: empresa.codigoPostal ?? undefined,
      localidade: empresa.localidade ?? undefined,
      email: empresa.email ?? undefined,
    },
    cliente: fatura.cliente ? {
      nome: fatura.cliente.nome,
      nif: fatura.cliente.nif ?? undefined,
      morada: fatura.cliente.morada ?? undefined,
    } : null,
    linhas: fatura.linhas.map((l) => ({
      descricao: l.descricao, quantidade: l.quantidade, precoUnit: l.precoUnit,
      taxaIva: l.taxaIva, subtotal: l.subtotal, iva: l.iva, total: l.total,
    })),
    subtotal: fatura.subtotal,
    ivaTotal: fatura.ivaTotal,
    total: fatura.total,
    observacoes: fatura.observacoes,
  });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  const pdf = await page.pdf({ format: "A4", margin: { top: "0", right: "0", bottom: "0", left: "0" }, printBackground: true });
  await browser.close();

  return new NextResponse(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fatura.numero.replace(/\//g, "-").replace(/\s/g, "_")}.pdf"`,
    },
  });
}
