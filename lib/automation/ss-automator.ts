// Segurança Social portal automation
// seg-social.pt uses Keycloak SSO at app.seg-social.pt/sso/login
import { chromium, type Page } from "playwright";

const SS_LOGIN = "https://app.seg-social.pt/sso/login";
const SS_DMR_URL = "https://app.seg-social.pt/pt_PT/segments/homepage/EntidadeEmpregadora/Remuneracoes/DeclaracaoMensalRemuneracoes/main.iface";

export interface ResultadoSS {
  sucesso: boolean;
  mensagem: string;
  referencia?: string;
}

async function loginSS(page: Page, nif: string, password: string): Promise<boolean> {
  await page.goto(SS_LOGIN, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2000);

  // SS Keycloak login — field is labeled "Utilizador" with NISS hint but accepts NIF too
  const userSelectors = [
    'input[name="username"]',
    'input[id="username"]',
    '#username',
    'input[type="text"]',
    'input[placeholder*="NISS"]',
    'input[placeholder*="utilizador"]',
    'input[autocomplete*="username"]',
  ];

  let filled = false;
  for (const sel of userSelectors) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 3000 })) {
        await el.fill(nif);
        filled = true;
        break;
      }
    } catch {}
  }
  if (!filled) return false;

  await page.locator('input[type="password"], input[name="password"], #password').first().fill(password);
  await page.waitForTimeout(500);

  const submitSelectors = [
    'input[type="submit"]',
    'button[type="submit"]',
    'button:has-text("Entrar")',
    'button:has-text("Login")',
    'button:has-text("Iniciar sessão")',
    '#kc-login',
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
  const url = page.url();
  const text = await page.textContent("body") ?? "";
  return !url.includes("/sso/login") && !url.includes("login") && !text.includes("Palavra-passe inválida");
}

export async function submeterDMRAutomatico(
  nifEntidade: string,
  passwordSS: string,
  xmlConteudo: string,
  periodo: { ano: number; mes: number }
): Promise<ResultadoSS> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    locale: "pt-PT",
    timezoneId: "Europe/Lisbon",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  try {
    const loggedIn = await loginSS(page, nifEntidade, passwordSS);
    if (!loggedIn) {
      return { sucesso: false, mensagem: "Credenciais da Segurança Social incorretas. Verifica o NIF/NISS e a password." };
    }

    // Navigate to DMR section
    await page.goto(SS_DMR_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(3000);

    // Click "Nova Declaração" or equivalent
    const newBtn = page.locator([
      'a:has-text("Nova Declaração")',
      'button:has-text("Nova Declaração")',
      'a:has-text("Entregar")',
      'button:has-text("Entregar")',
      'input[value="Nova"]',
      'a:has-text("Criar")',
    ].join(", ")).first();

    if (await newBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
      await newBtn.click();
      await page.waitForTimeout(3000);
    }

    // Try file upload first (most common method)
    const fileInput = page.locator('input[type="file"]').first();
    if (await fileInput.isVisible({ timeout: 6000 }).catch(() => false)) {
      const { writeFileSync, unlinkSync } = await import("fs");
      const tmpPath = `/tmp/dmr_${periodo.ano}${String(periodo.mes).padStart(2, "0")}.xml`;
      writeFileSync(tmpPath, xmlConteudo, "utf-8");
      await fileInput.setInputFiles(tmpPath);
      await page.waitForTimeout(2000);
      try { unlinkSync(tmpPath); } catch {}
    } else {
      // Manual period selection fallback
      const anoSel = page.locator('select[name*="ano"], select[id*="ano"], #anoReferencia').first();
      if (await anoSel.isVisible({ timeout: 3000 }).catch(() => false)) {
        await anoSel.selectOption(String(periodo.ano));
      }
      const mesSel = page.locator('select[name*="mes"], select[id*="mes"], #mesReferencia').first();
      if (await mesSel.isVisible({ timeout: 3000 }).catch(() => false)) {
        await mesSel.selectOption(String(periodo.mes).padStart(2, "0"));
      }
    }

    // Upload/confirm button
    const uploadBtn = page.locator([
      'button:has-text("Carregar")',
      'input[value="Carregar"]',
      'button:has-text("Submeter")',
      'button:has-text("Confirmar")',
      'button:has-text("Entregar")',
      'input[type="submit"]',
    ].join(", ")).first();

    if (await uploadBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await uploadBtn.click();
      await page.waitForTimeout(4000);
    }

    // Final confirmation
    const confirmBtn = page.locator('button:has-text("Confirmar"), input[value="Confirmar"], button:has-text("OK")').first();
    if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await confirmBtn.click();
      await page.waitForTimeout(3000);
    }

    const bodyText = await page.textContent("body") ?? "";
    const refMatch = bodyText.match(/\b(\d{4}[\/\-]\d{4,})\b/) ?? bodyText.match(/referência[:\s]+([A-Z0-9\-\/]{6,})/i);
    const referencia = refMatch?.[1];
    const sucesso = bodyText.includes("sucesso") || bodyText.includes("confirmad") || bodyText.includes("submetid") || !!referencia;

    return {
      sucesso,
      mensagem: sucesso ? "DMR submetida com sucesso na Segurança Social" : "Ocorreu um problema — verifica em app.seg-social.pt",
      referencia,
    };
  } catch (e: unknown) {
    return { sucesso: false, mensagem: `Erro: ${e instanceof Error ? e.message : String(e)}` };
  } finally {
    await browser.close();
  }
}
