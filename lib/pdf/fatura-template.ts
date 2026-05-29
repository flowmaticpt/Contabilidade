// Gera HTML de fatura em formato legal português
// Depois convertido para PDF via Playwright

export interface DadosFatura {
  numero: string;
  tipo: string;
  data: string;
  atcud?: string;
  qrCode?: string; // base64 data URL
  empresa: {
    nome: string; nif: string; morada?: string;
    codigoPostal?: string; localidade?: string; email?: string;
  };
  cliente?: {
    nome: string; nif?: string; morada?: string;
  } | null;
  linhas: Array<{
    descricao: string; quantidade: number; precoUnit: number; taxaIva: number; subtotal: number; iva: number; total: number;
  }>;
  subtotal: number; ivaTotal: number; total: number;
  observacoes?: string | null;
}

function eur(v: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(v);
}

function tipoLabel(tipo: string) {
  const map: Record<string, string> = {
    FATURA: "Fatura",
    FATURA_SIMPLIFICADA: "Fatura Simplificada",
    NOTA_CREDITO: "Nota de Crédito",
    RECIBO: "Recibo",
  };
  return map[tipo] ?? tipo;
}

export function gerarHTMLFatura(d: DadosFatura): string {
  const linhasHTML = d.linhas.map((l) => `
    <tr>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;">${l.descricao}</td>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;text-align:center;">${l.quantidade}</td>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;text-align:right;">${eur(l.precoUnit)}</td>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;text-align:center;">${l.taxaIva}%</td>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;text-align:right;">${eur(l.iva)}</td>
      <td style="padding:8px 6px;border-bottom:1px solid #f0f0f0;text-align:right;font-weight:600;">${eur(l.total)}</td>
    </tr>`).join("");

  // Group IVA rates for legal summary
  const ivaGroups = d.linhas.reduce((acc, l) => {
    const key = String(l.taxaIva);
    if (!acc[key]) acc[key] = { base: 0, iva: 0 };
    acc[key].base += l.subtotal;
    acc[key].iva += l.iva;
    return acc;
  }, {} as Record<string, { base: number; iva: number }>);

  const ivaSummaryHTML = Object.entries(ivaGroups).map(([taxa, v]) => `
    <tr style="font-size:11px;">
      <td style="padding:3px 6px;">IVA ${taxa}%</td>
      <td style="padding:3px 6px;text-align:right;">${eur(v.base)}</td>
      <td style="padding:3px 6px;text-align:right;">${eur(v.iva)}</td>
    </tr>`).join("");

  return `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 13px; color: #1a1a1a; background: white; padding: 40px; max-width: 800px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
  .logo { font-size: 22px; font-weight: 700; color: #2563eb; }
  .doc-title { text-align: right; }
  .doc-type { font-size: 20px; font-weight: 700; color: #1a1a1a; }
  .doc-num { font-size: 14px; color: #666; margin-top: 4px; }
  .doc-date { font-size: 13px; color: #666; margin-top: 2px; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
  .party { background: #f8f9fa; border-radius: 8px; padding: 16px; }
  .party-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #888; margin-bottom: 6px; font-weight: 600; }
  .party-name { font-size: 15px; font-weight: 700; color: #1a1a1a; margin-bottom: 4px; }
  .party-detail { font-size: 12px; color: #555; line-height: 1.5; }
  .atcud { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 8px 12px; margin-bottom: 24px; font-size: 11px; }
  .atcud-label { color: #3b82f6; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  thead th { background: #1a1a1a; color: white; padding: 10px 6px; font-size: 11px; font-weight: 600; text-align: left; }
  thead th:not(:first-child) { text-align: center; }
  thead th:last-child { text-align: right; }
  tbody tr:hover { background: #fafafa; }
  .totals { margin-left: auto; width: 280px; }
  .total-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; border-bottom: 1px solid #f0f0f0; }
  .total-final { display: flex; justify-content: space-between; padding: 10px 0; font-size: 16px; font-weight: 700; border-top: 2px solid #1a1a1a; margin-top: 4px; }
  .iva-table { margin-top: 16px; border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; }
  .iva-table table { margin: 0; }
  .iva-table th { background: #f3f4f6; color: #374151; padding: 6px; font-size: 11px; text-align: right; }
  .iva-table th:first-child { text-align: left; }
  .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 10px; color: #9ca3af; }
  .obs { background: #fffbeb; border-left: 3px solid #f59e0b; padding: 10px 14px; border-radius: 4px; font-size: 12px; margin-bottom: 24px; color: #78350f; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">${d.empresa.nome}</div>
      <div style="margin-top:6px;font-size:12px;color:#555;">
        NIF: ${d.empresa.nif}<br>
        ${d.empresa.morada ? d.empresa.morada + "<br>" : ""}
        ${d.empresa.codigoPostal ?? ""} ${d.empresa.localidade ?? ""}<br>
        ${d.empresa.email ?? ""}
      </div>
    </div>
    <div class="doc-title">
      <div class="doc-type">${tipoLabel(d.tipo)}</div>
      <div class="doc-num">${d.numero}</div>
      <div class="doc-date">${new Date(d.data).toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric" })}</div>
    </div>
  </div>

  ${d.atcud ? `<div class="atcud"><span class="atcud-label">ATCUD: </span>${d.atcud}</div>` : `<div style="background:#fff3cd;border:1px solid #ffc107;border-radius:6px;padding:8px 12px;margin-bottom:24px;font-size:11px;color:#856404;">⚠️ Fatura sem ATCUD — regista a série na AT em Empresa → Série AT</div>`}

  <div class="parties">
    <div class="party">
      <div class="party-label">Emitente</div>
      <div class="party-name">${d.empresa.nome}</div>
      <div class="party-detail">NIF: ${d.empresa.nif}</div>
    </div>
    <div class="party">
      <div class="party-label">Adquirente</div>
      <div class="party-name">${d.cliente?.nome ?? "Consumidor Final"}</div>
      ${d.cliente?.nif ? `<div class="party-detail">NIF: ${d.cliente.nif}</div>` : ""}
      ${d.cliente?.morada ? `<div class="party-detail">${d.cliente.morada}</div>` : ""}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:45%">Descrição</th>
        <th style="width:8%">Qtd.</th>
        <th style="width:14%">Preço Unit.</th>
        <th style="width:8%">IVA</th>
        <th style="width:12%">IVA €</th>
        <th style="width:13%">Total</th>
      </tr>
    </thead>
    <tbody>${linhasHTML}</tbody>
  </table>

  ${d.observacoes ? `<div class="obs">📝 ${d.observacoes}</div>` : ""}

  <div style="display:flex;gap:24px;align-items:flex-start;justify-content:flex-end;">
    <div class="iva-table" style="width:200px;">
      <table>
        <thead><tr>
          <th style="text-align:left;padding:6px;">Taxa</th>
          <th style="text-align:right;padding:6px;">Base</th>
          <th style="text-align:right;padding:6px;">IVA</th>
        </tr></thead>
        <tbody>${ivaSummaryHTML}</tbody>
      </table>
    </div>
    <div class="totals">
      <div class="total-row"><span style="color:#555;">Subtotal</span><span>${eur(d.subtotal)}</span></div>
      <div class="total-row"><span style="color:#555;">IVA</span><span>${eur(d.ivaTotal)}</span></div>
      <div class="total-final"><span>TOTAL</span><span style="color:#2563eb;">${eur(d.total)}</span></div>
    </div>
  </div>

  <div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb;">
    <div style="font-size:10px;color:#9ca3af;">
      Processado por Flowmatica Contabilidade<br>
      ${d.empresa.nome} · NIF ${d.empresa.nif}<br>
      ${d.numero} · ${new Date(d.data).toLocaleDateString("pt-PT")}
    </div>
    ${d.qrCode ? `<div style="text-align:center;"><img src="${d.qrCode}" width="80" height="80" style="display:block;"/><p style="font-size:9px;color:#9ca3af;margin-top:2px;">QR Code AT</p></div>` : ""}
  </div>
</body>
</html>`;
}
