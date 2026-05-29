// ATCUD — Código Único de Documento (Portaria 195/2020, atualizada 2022)
// Obrigatório em todas as faturas desde 1 janeiro 2023
// Formato: {CodigoValidacaoSerie}-{NumeroSequencial}

import QRCode from "qrcode";

// Gera o ATCUD para um documento
export function gerarATCUD(codigoValidacao: string, numeroSequencial: number): string {
  return `${codigoValidacao}-${numeroSequencial}`;
}

// Dados para o QR Code da fatura (Portaria 195/2020)
export interface DadosQRFatura {
  nifEmitente: string;
  nifAdquirente?: string | null;
  paisAdquirente?: string;
  tipoDoc: string;          // FT, FS, NC, FR, ND
  estadoDoc: string;        // N=normal, A=anulado
  data: Date;
  idUnico: string;          // número da fatura ex: "FT FT2026/1"
  atcud: string;
  // Bases por taxa IVA (Continente = PT)
  baseIsenta?: number;      // I2
  baseReduzida?: number;    // I8
  ivaReduzida?: number;     // I9
  baseIntermedia?: number;  // I6
  ivaIntermedia?: number;   // I7
  baseNormal?: number;      // I4
  ivaNormal?: number;       // I5
  totalImposto: number;     // N
  totalDoc: number;         // O
  retencao?: number;        // P
  hashQuatro?: string;      // Q — 4 chars do hash do documento
  numCertificacao?: string; // R — número de certificação AT (0 se não certificado)
}

export function gerarStringQR(d: DadosQRFatura): string {
  const fmt = (n?: number) => n ? n.toFixed(2) : undefined;
  const data = d.data.toISOString().slice(0, 10).replace(/-/g, "");

  const campos: [string, string | undefined][] = [
    ["A", d.nifEmitente],
    ["B", d.nifAdquirente ?? "999999990"],
    ["C", d.paisAdquirente ?? "PT"],
    ["D", d.tipoDoc],
    ["E", d.estadoDoc],
    ["F", data],
    ["G", d.idUnico],
    ["H", d.atcud],
    ["I1", "PT"],
    ["I2", fmt(d.baseIsenta)],
    ["I4", fmt(d.baseNormal)],
    ["I5", fmt(d.ivaNormal)],
    ["I6", fmt(d.baseIntermedia)],
    ["I7", fmt(d.ivaIntermedia)],
    ["I8", fmt(d.baseReduzida)],
    ["I9", fmt(d.ivaReduzida)],
    ["N", fmt(d.totalImposto)!],
    ["O", fmt(d.totalDoc)!],
    ["P", fmt(d.retencao ?? 0)],
    ["Q", d.hashQuatro ?? "AAAA"],
    ["R", d.numCertificacao ?? "0"],
  ];

  return campos
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}:${v}`)
    .join("*");
}

export async function gerarQRCodeBase64(stringQR: string): Promise<string> {
  const dataUrl = await QRCode.toDataURL(stringQR, {
    width: 160,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
  return dataUrl;
}

// Agrupa as linhas da fatura por taxa de IVA para o QR Code
export function agruparIVAPorTaxa(linhas: Array<{ taxaIva: number; subtotal: number; iva: number }>) {
  const grupos: Record<number, { base: number; iva: number }> = {};
  for (const l of linhas) {
    if (!grupos[l.taxaIva]) grupos[l.taxaIva] = { base: 0, iva: 0 };
    grupos[l.taxaIva].base += l.subtotal;
    grupos[l.taxaIva].iva += l.iva;
  }
  return {
    baseIsenta: grupos[0]?.base,
    baseReduzida: grupos[6]?.base,
    ivaReduzida: grupos[6]?.iva,
    baseIntermedia: grupos[13]?.base,
    ivaIntermedia: grupos[13]?.iva,
    baseNormal: grupos[23]?.base,
    ivaNormal: grupos[23]?.iva,
  };
}

// Tipo de documento AT a partir do tipo interno
export function tipoDocAT(tipo: string): string {
  const map: Record<string, string> = {
    FATURA: "FT",
    FATURA_SIMPLIFICADA: "FS",
    NOTA_CREDITO: "NC",
    RECIBO: "FR",
  };
  return map[tipo] ?? "FT";
}
