// Testa as credenciais sem submeter nada
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { chromium } from "playwright";

async function testarLoginAT(nif: string, password: string): Promise<boolean> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ locale: "pt-PT", timezoneId: "Europe/Lisbon" });
  const page = await context.newPage();
  try {
    await page.goto("https://www.acesso.gov.pt/v2/loginForm?partID=PFAP&path=/geral/dashboard", { timeout: 20000 });
    await page.waitForTimeout(2000);
    const nifField = page.locator('input[name="username"], input[id="username"], input[type="text"]').first();
    if (await nifField.isVisible({ timeout: 5000 }).catch(() => false)) {
      await nifField.fill(nif);
      await page.locator('input[type="password"]').first().fill(password);
      await Promise.all([
        page.waitForNavigation({ timeout: 15000 }).catch(() => {}),
        page.locator('button[type="submit"], input[type="submit"]').first().click(),
      ]);
      await page.waitForTimeout(3000);
      const url = page.url();
      return !url.includes("acesso.gov.pt") && !url.includes("loginForm");
    }
    return false;
  } finally {
    await browser.close();
  }
}

async function testarLoginSS(nif: string, password: string): Promise<boolean> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ locale: "pt-PT", timezoneId: "Europe/Lisbon" });
  const page = await context.newPage();
  try {
    await page.goto("https://app.seg-social.pt/sso/login", { timeout: 20000 });
    await page.waitForTimeout(2000);
    const userField = page.locator('input[name="username"], input[id="username"], input[type="text"]').first();
    if (await userField.isVisible({ timeout: 5000 }).catch(() => false)) {
      await userField.fill(nif);
      await page.locator('input[type="password"]').first().fill(password);
      await Promise.all([
        page.waitForNavigation({ timeout: 15000 }).catch(() => {}),
        page.locator('button[type="submit"], input[type="submit"], #kc-login').first().click(),
      ]);
      await page.waitForTimeout(3000);
      const url = page.url();
      const text = await page.textContent("body") ?? "";
      return !url.includes("/sso/login") && !text.includes("inválida");
    }
    return false;
  } finally {
    await browser.close();
  }
}

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { portal } = await req.json(); // "AT" | "SS"

  const empresa = await prisma.empresa.findFirst();
  if (!empresa) return NextResponse.json({ ok: false, erro: "Empresa não configurada" }, { status: 400 });

  const e = empresa as { nif: string; passwordAT?: string | null; passwordSS?: string | null };

  if (portal === "AT") {
    if (!e.passwordAT) return NextResponse.json({ ok: false, erro: "Password AT em falta" });
    const ok = await testarLoginAT(e.nif, e.passwordAT);
    return NextResponse.json({ ok, mensagem: ok ? "✅ Ligação ao Portal das Finanças bem sucedida" : "❌ Credenciais incorretas" });
  }

  if (portal === "SS") {
    if (!e.passwordSS) return NextResponse.json({ ok: false, erro: "Password SS em falta" });
    const ok = await testarLoginSS(e.nif, e.passwordSS);
    return NextResponse.json({ ok, mensagem: ok ? "✅ Ligação à Segurança Social bem sucedida" : "❌ Credenciais incorretas" });
  }

  return NextResponse.json({ ok: false, erro: "Portal inválido" }, { status: 400 });
}
