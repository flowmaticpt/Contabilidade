// AT portal uses acesso.gov.pt (central government auth service)
// Login flow: portaldasfinancas.gov.pt → acesso.gov.pt → back to AT
import { chromium, type Browser, type Page } from "playwright";

const ACESSO_LOGIN = "https://www.acesso.gov.pt/v2/loginForm?partID=PFAP&path=/geral/dashboard";
const AT_IVA_URL = "https://iva.portaldasfinancas.gov.pt/dp/inicio.action";
const AT_DASHBOARD = "https://sitfiscal.portaldasfinancas.gov.pt/geral/dashboard";

export interface ResultadoAT {
  sucesso: boolean;
  mensagem: string;
  referencia?: string;
}

async function loginAT(page: Page, nif: string, password: string): Promise<boolean> {
  // acesso.gov.pt is the central auth portal for all Portuguese government services
  await page.goto(ACESSO_LOGIN, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2000);

  // The acesso.gov.pt login form
  // NIF field — try multiple selectors for robustness
  const nifSelectors = [
    'input[name="username"]',
    'input[id="username"]',
    'input[type="text"][autocomplete*="username"]',
    'input[placeholder*="NIF"]',
    'input[placeholder*="utilizador"]',
    '#username',
  ];

  let nifFilled = false;
  for (const sel of nifSelectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 3000 })) {
        await el.fill(nif);
        nifFilled = true;
        break;
      }
    } catch {}
  }
  if (!nifFilled) return false;

  // Password field
  await page.locator('input[type="password"]').first().fill(password);
  await page.waitForTimeout(500);

  // Submit button
  const submitSelectors = [
    'button[type="submit"]',
    'input[type="submit"]',
    'button:has-text("Autenticar")',
    'button:has-text("Entrar")',
    'button:has-text("Login")',
    '#botaoConfirmar',
    '.btn-primary',
  ];

  for (const sel of submitSelectors) {
    try {
      const btn = page.locator(sel).first();
      if (await btn.isVisible({ timeout: 2000 })) {
        await Promise.all([
          page.waitForNavigation({ timeout: 20000 }).catch(() => {}),
          btn.click(),
        ]);
        break;
      }
    } catch {}
  }

  await page.waitForTimeout(3000);

  // Check if login succeeded — should be on AT dashboard now
  const url = page.url();
  const text = await page.textContent("body") ?? "";
  const loggedIn = !url.includes("acesso.gov.pt") && !url.includes("loginForm") &&
    (url.includes("portaldasfinancas") || text.includes("Logout") || text.includes("Sair"));

  return loggedIn;
}

export async function submeterDeclaracaoIVA(
  nif: string,
  password: string,
  dados: { ano: number; mes: number; ivaLiquidado: number; ivaDedutivel: number; ivaPagar: number; regimeIva: string }
): Promise<ResultadoAT> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    locale: "pt-PT",
    timezoneId: "Europe/Lisbon",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  try {
    const loggedIn = await loginAT(page, nif, password);
    if (!loggedIn) {
      return { sucesso: false, mensagem: "Credenciais incorretas ou portal indisponível. Verifica o NIF e a password do Portal das Finanças." };
    }

    // Navigate to IVA periodic declaration
    await page.goto(AT_IVA_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(3000);

    // Click "Nova Declaração" or "Entregar"
    const declBtn = page.locator([
      'a:has-text("Nova Declaração")',
      'button:has-text("Nova Declaração")',
      'a:has-text("Entregar Declaração")',
      'input[value="Nova Declaração"]',
      'a:has-text("Entregar")',
    ].join(", ")).first();

    if (await declBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
      await declBtn.click();
      await page.waitForTimeout(3000);
    }

    // Fill period
    const anoEl = page.locator('select[name*="ano"], input[name*="ano"], #ano').first();
    if (await anoEl.isVisible({ timeout: 5000 }).catch(() => false)) {
      const tag = await anoEl.evaluate((e) => e.tagName.toLowerCase());
      tag === "select" ? await anoEl.selectOption(String(dados.ano)) : await anoEl.fill(String(dados.ano));
    }

    const mesEl = page.locator('select[name*="mes"], select[name*="periodo"], #mes, select[name*="Mes"]').first();
    if (await mesEl.isVisible({ timeout: 5000 }).catch(() => false)) {
      await mesEl.selectOption(String(dados.mes).padStart(2, "0"));
    }

    // Continue to form
    const continueBtn = page.locator('button:has-text("Continuar"), input[value="Continuar"], button:has-text("Seguinte"), input[value="Seguinte"]').first();
    if (await continueBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await continueBtn.click();
      await page.waitForTimeout(3000);
    }

    // Fill IVA values — Portuguese IVA form uses specific field names
    // Campo 40 = base tributável vendas; Campo 41 = imposto liquidado; Campo 24 = imposto dedutível
    await fillIVAField(page, [
      '#campo41', 'input[name="campo41"]', 'input[id*="ImpostoLiquidado"]', 'input[id*="campo_41"]',
    ], dados.ivaLiquidado);

    await fillIVAField(page, [
      '#campo24', 'input[name="campo24"]', 'input[id*="ImpostoDedutivel"]', 'input[id*="campo_24"]',
    ], dados.ivaDedutivel);

    await page.waitForTimeout(1000);

    // Submit
    const submitBtn = page.locator([
      'button:has-text("Submeter")',
      'input[value="Submeter"]',
      'button:has-text("Confirmar e Submeter")',
      'button:has-text("Entregar")',
      'input[value="Entregar"]',
    ].join(", ")).first();

    if (await submitBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(4000);
    }

    // Final confirmation dialog
    const confirmBtn = page.locator('button:has-text("Confirmar"), input[value="Confirmar"]').first();
    if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await confirmBtn.click();
      await page.waitForTimeout(4000);
    }

    const bodyText = await page.textContent("body") ?? "";
    const refMatch = bodyText.match(/\b(\d{4}[\/\-]\d{4,})\b/) ?? bodyText.match(/referência[:\s]+([A-Z0-9\-\/]{6,})/i);
    const referencia = refMatch?.[1];
    const sucesso = bodyText.includes("sucesso") || bodyText.includes("submetid") || bodyText.includes("confirmad") || !!referencia;

    return {
      sucesso,
      mensagem: sucesso ? "Declaração de IVA submetida com sucesso no Portal das Finanças" : "Erro ao submeter — verifica o portal",
      referencia,
    };
  } catch (e: unknown) {
    return { sucesso: false, mensagem: `Erro inesperado: ${e instanceof Error ? e.message : String(e)}` };
  } finally {
    await browser.close();
  }
}

async function fillIVAField(page: Page, selectors: string[], value: number) {
  const valStr = value.toFixed(2).replace(".", ",");
  for (const sel of selectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 2000 })) {
        await el.click({ clickCount: 3 });
        await el.fill(valStr);
        return;
      }
    } catch {}
  }
}
