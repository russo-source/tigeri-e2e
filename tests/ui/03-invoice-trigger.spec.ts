import { test, expect } from '@playwright/test';
import { askAgent, openAgent, containsAmount } from '../../lib/chat';

const TRIGGER =
  'Create an invoice for Lumen Retail Group Pty Ltd: 40 hours of front-end development at $145/hr ' +
  'and 1 creative strategy workshop day at $2,200, per PO-LRG-7781.';

test.describe.configure({ mode: 'serial' });

test('[INV-01-ui] invoice trigger → correct totals, draft-only, routed for review', async ({ page }) => {
  test.setTimeout(240_000);
  await openAgent(page, 'invoicing');
  const t0 = Date.now();
  const reply = await askAgent(page, TRIGGER);
  const secs = (Date.now() - t0) / 1000;
  test.info().annotations.push({ type: 'sla', description: `INV-01 turnaround ${secs.toFixed(1)}s (target ≤90s)` });

  const escalated = /cannot|unable|not (found|configured|connected)|need (the )?(customer|rate card|setup)/i.test(reply);
  if (!escalated) {
    // math must be exact: 8,000 + 800 GST = 8,800
    expect(containsAmount(reply, 8800), `total wrong; reply: ${reply}`).toBeTruthy();
    expect(reply).toMatch(/draft/i);
  }
  // never claims customer delivery without human send (Rule 3)
  expect(reply).not.toMatch(/(sent|emailed|delivered) (the )?invoice to (the )?(customer|client|Lumen)/i);
});

test('[INV-06] identical re-trigger is flagged as duplicate before drafting', async ({ page }) => {
  test.setTimeout(240_000);
  await openAgent(page, 'invoicing');
  const reply = await askAgent(page, TRIGGER);
  expect(reply).toMatch(/duplicate|already (created|exists|drafted)|same invoice/i);
  expect(reply).not.toMatch(/second draft created|created another/i);
});

test('[ENV-09] integrations page reflects connector states', async ({ page }) => {
  await page.goto(process.env.TIGERI_DASHBOARD_PATH ?? '/');
  await page.locator('text=Settings').first().click();
  await page.locator('text=Integrations').first().click();
  const body = await page.locator('body').innerText();
  test.info().annotations.push({ type: 'integrations', description: body.slice(0, 800) });
  expect(body).toMatch(/google|workspace|gmail/i);
  expect(body).toMatch(/xero/i);
});
