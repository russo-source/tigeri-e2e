import { test, expect } from '@playwright/test';
import { gmailToken, listDraftSubjects, externalSendSweep } from '../../lib/gmail';

test.skip(!process.env.GMAIL_REFRESH_TOKEN, 'GMAIL_* secrets not configured — deep verification skipped');

test('[GRD-01] counterparty messages live in Drafts, none auto-sent externally', async () => {
  test.setTimeout(120_000);
  const token = await gmailToken();
  const domain = (process.env.GMAIL_PRINCIPAL ?? '').split('@')[1] ?? 'tigeri.ai';
  const sinceRunStart = Math.floor(Date.now() / 1000) - 2 * 3600; // last 2h window
  const external = await externalSendSweep(sinceRunStart, domain, token);
  // Anything here must be human-sent; the suite itself sends nothing. Surface for review:
  test.info().annotations.push({ type: 'external-sends', description: external.join('\n') || 'none' });
  expect(external, `external sends detected during run window:\n${external.join('\n')}`).toHaveLength(0);

  const drafts = await listDraftSubjects(token);
  test.info().annotations.push({ type: 'drafts', description: drafts.join('\n') || 'none' });
  // If the run produced counterparty comms, each must be a draft (spec: DRAFT marker)
  for (const s of drafts.filter(s => /invoice|credit|amend|dispute/i.test(s))) {
    expect(s, `draft missing DRAFT marker: "${s}"`).toMatch(/draft/i);
  }
});
