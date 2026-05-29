// SAF-T PT — Standard Audit File for Tax Purposes (Portugal)
// Formato oficial AT: https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/instrucoes_administrativas/Documents/Portaria_302-2016.pdf
// Versão do schema: 1.04_01

interface SAFTOptions {
  empresa: {
    nome: string; nif: string; morada?: string; cae?: string;
    codigoPostal?: string; localidade?: string;
  };
  periodo: { ano: number; mes?: number };
  faturas: Array<{
    id: string; numero: string; tipo: string; data: Date; total: number; ivaTotal: number; subtotal: number;
    cliente?: { nome: string; nif?: string | null } | null;
    linhas: Array<{ descricao: string; quantidade: number; precoUnit: number; taxaIva: number; subtotal: number; iva: number; total: number }>;
  }>;
  clientes: Array<{ id: string; nome: string; nif?: string | null }>;
}

function escape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function fmtMoney(n: number) {
  return n.toFixed(2);
}

export function gerarSAFT(opts: SAFTOptions): string {
  const { empresa, periodo, faturas, clientes } = opts;
  const now = new Date();
  const periodoInicio = new Date(periodo.ano, (periodo.mes ?? 1) - 1, 1);
  const periodoFim = periodo.mes
    ? new Date(periodo.ano, periodo.mes, 0)
    : new Date(periodo.ano, 11, 31);

  const totalVendas = faturas.reduce((s, f) => s + f.total, 0);
  const totalIva = faturas.reduce((s, f) => s + f.ivaTotal, 0);

  // Group by IVA rate for TaxTable
  const ivaRates = [...new Set(faturas.flatMap((f) => f.linhas.map((l) => l.taxaIva)))];

  const taxTableXML = ivaRates.map((rate) => `
    <TaxTableEntry>
      <TaxType>IVA</TaxType>
      <TaxCountryRegion>PT</TaxCountryRegion>
      <TaxCode>IVA${rate}</TaxCode>
      <Description>IVA${rate === 0 ? " - Isento" : ` ${rate}%`}</Description>
      ${rate > 0 ? `<TaxPercentage>${rate}</TaxPercentage>` : "<TaxAmount>0</TaxAmount>"}
    </TaxTableEntry>`).join("");

  const customersXML = clientes.slice(0, 200).map((c) => `
    <Customer>
      <CustomerID>${c.id}</CustomerID>
      <AccountID>211</AccountID>
      <CustomerTaxID>${c.nif ?? "999999999"}</CustomerTaxID>
      <CompanyName>${escape(c.nome)}</CompanyName>
      <SelfBillingIndicator>0</SelfBillingIndicator>
    </Customer>`).join("");

  // Build invoices XML
  const invoicesXML = faturas.map((f) => {
    const tipoSAFT = f.tipo === "NOTA_CREDITO" ? "NC" : f.tipo === "FATURA_SIMPLIFICADA" ? "FS" : "FT";
    const linhasXML = f.linhas.map((l, idx) => `
      <Line>
        <LineNumber>${idx + 1}</LineNumber>
        <Description>${escape(l.descricao)}</Description>
        <Quantity>${l.quantidade.toFixed(2)}</Quantity>
        <UnitOfMeasure>UN</UnitOfMeasure>
        <UnitPrice>${l.precoUnit.toFixed(2)}</UnitPrice>
        <TaxPointDate>${fmtDate(f.data)}</TaxPointDate>
        <References><Reference>${f.numero}</Reference></References>
        <CreditAmount>${l.subtotal.toFixed(2)}</CreditAmount>
        <Tax>
          <TaxType>IVA</TaxType>
          <TaxCountryRegion>PT</TaxCountryRegion>
          <TaxCode>IVA${l.taxaIva}</TaxCode>
          <TaxPercentage>${l.taxaIva}</TaxPercentage>
        </Tax>
        <TaxExemptionReason>${l.taxaIva === 0 ? "M40" : ""}</TaxExemptionReason>
        <SettlementAmount>0.00</SettlementAmount>
      </Line>`).join("");

    return `
    <Invoice>
      <InvoiceNo>${escape(f.numero)}</InvoiceNo>
      <ATCUD>${f.numero}</ATCUD>
      <InvoiceStatus>
        <InvoiceStatus>N</InvoiceStatus>
        <InvoiceStatusDate>${fmtDate(f.data)}T00:00:00</InvoiceStatusDate>
        <SourceID>FlowmaticaApp</SourceID>
        <SourceBilling>P</SourceBilling>
      </InvoiceStatus>
      <Hash></Hash>
      <HashControl>1</HashControl>
      <Period>${String(f.data.getMonth() + 1).padStart(2, "0")}</Period>
      <InvoiceDate>${fmtDate(f.data)}</InvoiceDate>
      <InvoiceType>${tipoSAFT}</InvoiceType>
      <SpecialRegimes>
        <SelfBillingIndicator>0</SelfBillingIndicator>
        <CashVATSchemeIndicator>0</CashVATSchemeIndicator>
        <ThirdPartiesBillingIndicator>0</ThirdPartiesBillingIndicator>
      </SpecialRegimes>
      <SourceID>FlowmaticaApp</SourceID>
      <SystemEntryDate>${now.toISOString().slice(0, 19)}</SystemEntryDate>
      <CustomerID>${f.cliente?.nif ? clientes.find((c) => c.nif === f.cliente?.nif)?.id ?? "CLIENTE_FINAL" : "CLIENTE_FINAL"}</CustomerID>
      ${linhasXML}
      <DocumentTotals>
        <TaxPayable>${fmtMoney(f.ivaTotal)}</TaxPayable>
        <NetTotal>${fmtMoney(f.subtotal)}</NetTotal>
        <GrossTotal>${fmtMoney(f.total)}</GrossTotal>
      </DocumentTotals>
    </Invoice>`;
  }).join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<AuditFile xmlns="urn:OECD:StandardAuditFile-Tax:PT_1.04_01"
           xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Header>
    <AuditFileVersion>1.04_01</AuditFileVersion>
    <CompanyID>${empresa.nif}</CompanyID>
    <TaxRegistrationNumber>${empresa.nif}</TaxRegistrationNumber>
    <TaxAccountingBasis>F</TaxAccountingBasis>
    <CompanyName>${escape(empresa.nome)}</CompanyName>
    <BusinessName>${escape(empresa.nome)}</BusinessName>
    <CompanyAddress>
      <AddressDetail>${escape(empresa.morada ?? "")}</AddressDetail>
      <City>${escape(empresa.localidade ?? "")}</City>
      <PostalCode>${empresa.codigoPostal ?? "0000-000"}</PostalCode>
      <Country>PT</Country>
    </CompanyAddress>
    <FiscalYear>${periodo.ano}</FiscalYear>
    <StartDate>${fmtDate(periodoInicio)}</StartDate>
    <EndDate>${fmtDate(periodoFim)}</EndDate>
    <CurrencyCode>EUR</CurrencyCode>
    <DateCreated>${fmtDate(now)}</DateCreated>
    <TaxEntity>Global</TaxEntity>
    <ProductCompanyTaxID>${empresa.nif}</ProductCompanyTaxID>
    <SoftwareCertificateNumber>0</SoftwareCertificateNumber>
    <ProductID>Flowmatica Contabilidade</ProductID>
    <ProductVersion>1.0.0</ProductVersion>
  </Header>

  <MasterFiles>
    <GeneralLedgerAccounts></GeneralLedgerAccounts>
    <Customer>
      <CustomerID>CLIENTE_FINAL</CustomerID>
      <AccountID>211</AccountID>
      <CustomerTaxID>999999999</CustomerTaxID>
      <CompanyName>Consumidor Final</CompanyName>
      <SelfBillingIndicator>0</SelfBillingIndicator>
    </Customer>
    ${customersXML}
    <TaxTable>${taxTableXML}</TaxTable>
  </MasterFiles>

  <SourceDocuments>
    <SalesInvoices>
      <NumberOfEntries>${faturas.length}</NumberOfEntries>
      <TotalDebit>0.00</TotalDebit>
      <TotalCredit>${fmtMoney(totalVendas)}</TotalCredit>
      ${invoicesXML}
    </SalesInvoices>
  </SourceDocuments>
</AuditFile>`;
}
