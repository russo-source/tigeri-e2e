import { test as setup, expect } from '@playwright/test';
import { SEL } from '../lib/selectors';
import fs from 'fs';

setup('authenticate', async ({ page }) => {
  fs.mkdirSync('.auth', { recursive: true });
  await page.goto('/');
  // Already logged in? (storage reuse across local runs)
  if (!(await page.locator(SEL.loginPassword).count())) {
    await page.context().storageState({ path: '.auth/state.json' });
    return;
  }
  await page.locator(SEL.loginEmail).fill(process.env.TIGERI_EMAIL!);
  await page.locator(SEL.loginPassword).fill(process.env.TIGERI_PASSWORD!);
  await page.locator(SEL.loginSubmit).click();
  await expect(page.locator(SEL.chatInput)).toBeVisible({ timeout: 30_000 });
  await page.context().storageState({ path: '.auth/state.json' });
});
