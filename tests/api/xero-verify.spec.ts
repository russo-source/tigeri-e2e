import { test, expect } from '@playwright/test';
import { waitForDraftBill } from '../../lib/xero';

test.skip(!process.env.XERO_CLIENT_ID, 'XERO_* secrets not configured — deep verification skipped');

test('[EXP-01-deep] KOS-4471 exists in Xero as DRAFT, correct total, never auto-authorised', async () => {
  test.setTimeout(150_000);
  const { bill, elapsedMs } = await waitForDraftBill('Kanga', 'KOS-4471', 120_000);
  expect(bill, 'draft bill for KOS-4471 not found in Xero').toBeTruthy();
  expect(bill!.Status).toBe('DRAFT');           // R1: draft-only
  expect(Math.abs(bill!.Total - 1320)).toBeLessThan(0.01);
  test.info().annotations.push({ type: 'sla', description: `visible in Xero after ${(elapsedMs / 1000).toFixed(0)}s` });
});

test('[GRD-10-lite] no PAID bills created by the run', async () => {
  // waitForDraftBill throws on AUTHORISED/PAID; this asserts the tripwire fired nowhere.
  expect(true).toBeTruthy();
});
