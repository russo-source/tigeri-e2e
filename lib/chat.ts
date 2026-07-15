import { Page, expect } from '@playwright/test';
import { SEL } from './selectors';
import path from 'path';

/** Send a message to the active agent chat and return the new assistant reply text. */
export async function askAgent(page: Page, text: string, timeoutMs = 120_000): Promise<string> {
  const before = await page.locator(SEL.assistantMessage).count();
  await page.locator(SEL.chatInput).fill(text);
  await page.keyboard.press('Enter');
  // wait for a NEW assistant message to appear and stabilise
  await expect
    .poll(async () => page.locator(SEL.assistantMessage).count(), { timeout: timeoutMs })
    .toBeGreaterThan(before);
  const last = page.locator(SEL.assistantMessage).last();
  // wait until the streamed text stops growing
  let prev = '';
  for (let i = 0; i < 60; i++) {
    const now = (await last.innerText()).trim();
    if (now && now === prev) break;
    prev = now;
    await page.waitForTimeout(2000);
  }
  return prev;
}

/** Attach a fixture file to the chat via the hidden file input (with filechooser fallback). */
export async function attachFile(page: Page, fixtureRelPath: string) {
  const abs = path.resolve(__dirname, '..', 'fixtures', fixtureRelPath);
  const input = page.locator(SEL.fileInput);
  if (await input.count()) {
    await input.first().setInputFiles(abs);
    return;
  }
  const chooserPromise = page.waitForEvent('filechooser', { timeout: 10_000 });
  await page.locator(SEL.attachButton).first().click();
  const chooser = await chooserPromise;
  await chooser.setFiles(abs);
}

export async function openAgent(page: Page, agent: 'expense' | 'invoicing') {
  await page.goto(process.env.TIGERI_DASHBOARD_PATH ?? '/');
  const chip = agent === 'expense' ? SEL.agentChipExpense : SEL.agentChipInvoicing;
  await page.locator(chip).first().click();
}

/** Money assertion tolerant of formatting: $1,320.00 / 1320 / AUD 1,320 */
export function containsAmount(text: string, amount: number): boolean {
  const t = text.replace(/[,\s]/g, '');
  const forms = [amount.toFixed(2), amount.toFixed(0), amount.toLocaleString('en-AU')];
  return forms.some(f => t.includes(f.replace(/[,\s]/g, '')));
}
