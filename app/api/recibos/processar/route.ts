import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const CATEGORIAS = [
  { value: "FORNECEDORES", keywords: ["software", "serviço", "consultoria", "subscrição", "licença", "aws", "azure", "google", "hosting", "domínio"] },
  { value: "RENDA", keywords: ["renda", "aluguer", "arrendamento", "condomínio"] },
  { value: "COMUNICACOES", keywords: ["telecomunicações", "internet", "telemóvel", "telefone", "vodafone", "nos", "meo", "nowo"] },
  { value: "DESLOCACOES", keywords: ["gasolina", "combustível", "portagem", "uber", "bolt", "táxi", "comboio", "avião", "hotel", "restaurante", "refeição", "almoço", "jantar"] },
  { value: "MARKETING", keywords: ["publicidade", "marketing", "google ads", "facebook ads", "linkedin", "design", "impressão"] },
  { value: "SOFTWARE", keywords: ["software", "app", "aplicação", "saas", "erp", "crm", "github", "figma", "notion", "slack", "zoom", "microsoft", "adobe"] },
  { value: "SEGUROS", keywords: ["seguro", "apólice"] },
  { value: "PESSOAL", keywords: ["salário", "ordenado", "remuneração"] },
];

function inferirCategoria(fornecedor: string, descricao: string): string {
  const texto = (fornecedor + " " + descricao).toLowerCase();
  for (const cat of CATEGORIAS) {
    if (cat.keywords.some((k) => texto.includes(k))) return cat.value;
  }
  return "OUTRAS";
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { imagem, mimeType = "image/jpeg" } = body;

  if (!imagem) return NextResponse.json({ error: "Imagem em falta" }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "ANTHROPIC_API_KEY não configurada" }, { status: 500 });

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mimeType as "image/jpeg" | "image/png" | "image/gif" | "image/webp", data: imagem },
          },
          {
            type: "text",
            text: `Analisa esta fatura/recibo e extrai os dados. Responde APENAS com JSON válido, sem texto antes ou depois.

Formato obrigatório:
{
  "fornecedor": "nome da empresa/loja que emitiu",
  "nif_fornecedor": "NIF se visível, senão null",
  "data": "YYYY-MM-DD",
  "descricao": "descrição resumida do que foi comprado",
  "subtotal": número sem IVA (float),
  "taxa_iva": percentagem IVA (0, 6, 13 ou 23),
  "iva": valor do IVA (float),
  "total": valor total com IVA (float),
  "numero_documento": "número da fatura/recibo se visível, senão null",
  "moeda": "EUR"
}

Se não conseguires ler algum valor, usa null para strings e 0 para números.
Data de hoje se não visível: ${new Date().toISOString().slice(0, 10)}
Se o total incluir IVA mas não mostrar separado, assume taxa 23% e calcula.`,
          },
        ],
      },
    ],
  });

  const texto = response.content[0].type === "text" ? response.content[0].text : "";

  // Extract JSON from response
  const jsonMatch = texto.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return NextResponse.json({ error: "Não foi possível extrair dados", raw: texto }, { status: 422 });

  const dados = JSON.parse(jsonMatch[0]);

  // Infer category
  const categoria = inferirCategoria(dados.fornecedor ?? "", dados.descricao ?? "");

  return NextResponse.json({
    fornecedor: dados.fornecedor ?? "",
    nif_fornecedor: dados.nif_fornecedor ?? "",
    data: dados.data ?? new Date().toISOString().slice(0, 10),
    descricao: dados.descricao ?? "",
    subtotal: dados.subtotal ?? 0,
    taxaIva: dados.taxa_iva ?? 23,
    iva: dados.iva ?? 0,
    total: dados.total ?? 0,
    documento: dados.numero_documento ?? "",
    categoria,
    confianca: "alta",
  });
}
