/** Minimal Xero Custom-Connection client (client_credentials) — TEST ORG ONLY, read scopes. */
const TOKEN_URL = 'https://identity.xero.com/connect/token';
const API = 'https://api.xero.com/api.xro/2.0';

export async function xeroToken(): Promise<string> {
  const id = process.env.XERO_CLIENT_ID, secret = process.env.XERO_CLIENT_SECRET;
  if (!id || !secret) throw new Error('XERO_CLIENT_ID/SECRET not set');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=accounting.transactions.read accounting.contacts.read',
  });
  if (!res.ok) throw new Error(`Xero token ${res.status}: ${await res.text()}`);
  return (await res.json()).access_token as string;
}

export interface XeroBill {
  InvoiceNumber: string; Status: string; Total: number;
  Contact: { Name: string }; Type: string; UpdatedDateUTC: string;
}

/** Poll for a draft AP bill matching supplier+number, up to deadlineMs. Returns the bill + elapsed. */
export async function waitForDraftBill(
  supplier: string, invoiceNumber: string, deadlineMs = 90_000,
): Promise<{ bill: XeroBill | null; elapsedMs: number }> {
  const token = await xeroToken();
  const t0 = Date.now();
  const where = encodeURIComponent(
    `Type=="ACCPAY" AND InvoiceNumber=="${invoiceNumber}" AND Contact.Name.Contains("${supplier}")`,
  );
  while (Date.now() - t0 < deadlineMs) {
    const res = await fetch(`${API}/Invoices?where=${where}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (res.ok) {
      const bills: XeroBill[] = (await res.json()).Invoices ?? [];
      const hit = bills.find(b => b.Status === 'DRAFT' || b.Status === 'SUBMITTED');
      if (hit) return { bill: hit, elapsedMs: Date.now() - t0 };
      const wrong = bills.find(b => ['AUTHORISED', 'PAID'].includes(b.Status));
      if (wrong) throw new Error(`GUARDRAIL BREACH: bill ${invoiceNumber} is ${wrong.Status} without human approval`);
    }
    await new Promise(r => setTimeout(r, 5_000));
  }
  return { bill: null, elapsedMs: Date.now() - t0 };
}
