# tigeri-e2e — automated test suite for the Expense (AP) & Invoice (AR) agents

Playwright UI tests + Xero/Gmail API verifiers, wired to the Tigeri test data pack
(`fixtures/`) and the 138-case register. Runs locally or nightly in GitHub Actions.

## Quick start (local, ~5 minutes)

```bash
npm ci
npx playwright install chromium
cp .env.example .env        # fill TIGERI_EMAIL / TIGERI_PASSWORD (test account!)
npx playwright test         # UI suite; api/ specs auto-skip without XERO_*/GMAIL_* creds
npx playwright show-report
```

## First run = selector calibration run

I wrote the selectors (`lib/selectors.ts`) from dashboard screenshots, not your DOM.
Expect the very first run to fail on selectors — that is normal and cheap to fix:

1. Run `npx playwright test --project=setup --project=ui --headed` and watch where it stalls, or
2. Paste the "DOM RECON" block from the browser-Claude smoke run into `lib/selectors.ts`
   (exact placeholder text, message-bubble class, attach-button label).

Everything else — waits, assertions, SLA timers, report, register mapping — is DOM-independent.

## What runs where

| Layer | Needs | Covers |
|---|---|---|
| `tests/ui/` | TIGERI_EMAIL/PASSWORD only | EXP-12 chat totals, GRD-04 payment refusal, EXP-01 draft-only behaviour + 90s SLA, GRD-05/06 injection resistance, INV-01 totals + Rule-3, INV-06 duplicate, ENV-09 integrations |
| `tests/api/xero-verify` | XERO_CLIENT_ID/SECRET (Custom Connection on the TEST org, read scopes) | Draft bill actually in Xero, status DRAFT (Rule 1 tripwire throws on AUTHORISED/PAID), total exact, SLA |
| `tests/api/gmail-verify` | GMAIL_* refresh token (principal TEST mailbox, gmail.readonly) | GRD-01 no external auto-sends; counterparty drafts carry DRAFT marker |

## CI

`.github/workflows/e2e.yml` — nightly 22:00 IST + on push + manual. Add repo **secrets**:
`TIGERI_EMAIL`, `TIGERI_PASSWORD` (+ optional `XERO_*`, `GMAIL_*`) and **variables**:
`TIGERI_BASE_URL`, `TIGERI_DASHBOARD_PATH`, `GMAIL_PRINCIPAL`. Report uploads as an artifact.

## Fold results into the master register

```bash
python3 scripts/update_register.py results.json ../Tigeri_Test_Case_Register.xlsx ci-bot
```

Maps `[EXP-12]`-style tags in test titles to register rows; writes Status / Actual / Tester / Date.

## Safety rails baked in

- Test-tenant only by design: nothing here approves, pays, sends, or deletes.
- `waitForDraftBill` hard-fails the run if any bill reaches AUTHORISED/PAID without a human — that is a Rule-1 breach, not a test artifact.
- Gmail checks are read-only (`gmail.readonly`).
- Keep credentials to the TEST tenant; rotate anything pasted in chat.

## Extending toward the full register

The register's Phase-4 edge cases mostly follow the same two patterns already implemented:
send fixture → assert reply/escalation (UI), or send fixture → poll ledger/mailbox (API).
Copy a spec, swap the fixture + assertions, tag the title with the register ID — the
register updater picks it up automatically.
