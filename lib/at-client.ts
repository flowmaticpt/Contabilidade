// AT Webservice client — comunicação de faturas (DL 198/2012)
// Endpoint produção: https://faturas.portaldasfinancas.gov.pt/faturasWSService
// Endpoint teste:    https://faturas.uat.portaldasfinancas.gov.pt/faturasWSService

const AT_ENDPOINT_PROD = "https://faturas.portaldasfinancas.gov.pt/faturasWSService";
const AT_ENDPOINT_TEST = "https://faturas.uat.portaldasfinancas.gov.pt/faturasWSService";
const ATCUD_ENDPOINT = "https://www.portaldasfinancas.gov.pt/at/html/principal.html";

function soapEnvelope(nif: string, password: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
  xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
  <soapenv:Header>
    <wsse:Security>
      <wsse:UsernameToken>
        <wsse:Username>${nif}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${password}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  </soapenv:Header>
  <soapenv:Body>${body}</soapenv:Body>
</soapenv:Envelope>`;
}

export interface FaturaAT {
  numero: string;
  data: string; // YYYY-MM-DD
  total: number;
  ivaTotal: number;
  clienteNif?: string | null;
  tipoDoc: string; // FT, FS, FR, NC, ND
}

export async function comunicarFaturasAT(
  nifEmitente: string,
  password: string,
  faturas: FaturaAT[],
  periodo: { ano: number; mes: number },
  teste = false
): Promise<{ sucesso: boolean; erros?: string[]; resposta?: string }> {
  const endpoint = teste ? AT_ENDPOINT_TEST : AT_ENDPOINT_PROD;

  const faturasXML = faturas.map((f) => `
    <Fatura>
      <NumeroFatura>${f.numero}</NumeroFatura>
      <Data>${f.data}</Data>
      <TipoDocumento>${f.tipoDoc}</TipoDocumento>
      <ValorTotal>${f.total.toFixed(2)}</ValorTotal>
      <ValorIVA>${f.ivaTotal.toFixed(2)}</ValorIVA>
      ${f.clienteNif ? `<NifAdquirente>${f.clienteNif}</NifAdquirente>` : ""}
    </Fatura>`).join("");

  const body = `
    <tns:comunicacaoFaturasWS xmlns:tns="https://faturas.portaldasfinancas.gov.pt/">
      <NifEmitente>${nifEmitente}</NifEmitente>
      <Periodo>${periodo.ano}${String(periodo.mes).padStart(2, "0")}</Periodo>
      <Faturas>${faturasXML}</Faturas>
    </tns:comunicacaoFaturasWS>`;

  const envelope = soapEnvelope(nifEmitente, password, body);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "text/xml;charset=UTF-8",
        "SOAPAction": "comunicacaoFaturasWS",
      },
      body: envelope,
    });

    const texto = await res.text();

    if (!res.ok || texto.includes("Fault")) {
      const match = texto.match(/<faultstring>([\s\S]*?)<\/faultstring>/);
      return { sucesso: false, erros: [match?.[1] ?? "Erro AT desconhecido"], resposta: texto };
    }

    return { sucesso: true, resposta: texto };
  } catch (e: unknown) {
    return { sucesso: false, erros: [e instanceof Error ? e.message : "Erro de rede"] };
  }
}

// Registar série para ATCUD
export async function registarSerieAT(
  nif: string,
  password: string,
  serie: string,
  tipoDoc: string,
  teste = false
): Promise<{ sucesso: boolean; codigoValidacao?: string; erro?: string }> {
  const endpoint = teste ? AT_ENDPOINT_TEST : AT_ENDPOINT_PROD;

  const body = `
    <tns:comunicacaoSeriesDocumentosWS xmlns:tns="https://faturas.portaldasfinancas.gov.pt/">
      <NifComunicante>${nif}</NifComunicante>
      <Serie>${serie}</Serie>
      <TipoSerie>N</TipoSerie>
      <ClasseDoc>SI</ClasseDoc>
      <TipoDoc>${tipoDoc}</TipoDoc>
      <NumInicialSeq>1</NumInicialSeq>
      <DataInicioPrev>${new Date().toISOString().slice(0, 10)}</DataInicioPrev>
      <MeioProcessamento>PI</MeioProcessamento>
    </tns:comunicacaoSeriesDocumentosWS>`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/xml;charset=UTF-8", "SOAPAction": "comunicacaoSeriesDocumentosWS" },
      body: soapEnvelope(nif, password, body),
    });

    const texto = await res.text();
    const codigoMatch = texto.match(/<codValidacaoSerie>(.*?)<\/codValidacaoSerie>/);

    if (codigoMatch) return { sucesso: true, codigoValidacao: codigoMatch[1] };
    const erroMatch = texto.match(/<faultstring>([\s\S]*?)<\/faultstring>/);
    return { sucesso: false, erro: erroMatch?.[1] ?? "Erro ao registar série" };
  } catch (e: unknown) {
    return { sucesso: false, erro: e instanceof Error ? e.message : "Erro de rede" };
  }
}

// Gera ATCUD: CODIGOVALIDACAO-NUMEROSEQ
export function gerarATCUD(codigoValidacao: string, numeroSequencial: number): string {
  return `${codigoValidacao}-${numeroSequencial}`;
}
