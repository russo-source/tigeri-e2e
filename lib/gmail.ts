/** Minimal Gmail REST client via OAuth refresh token — principal TEST mailbox, read-only. */
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export async function gmailToken(): Promise<string> {
  const { GMAIL_CLIENT_ID: id, GMAIL_CLIENT_SECRET: secret, GMAIL_REFRESH_TOKEN: rt } = process.env;
  if (!id || !secret || !rt) throw new Error('GMAIL_* not set');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: rt, grant_type: 'refresh_token' }),
  });
  if (!res.ok) throw new Error(`Gmail token ${res.status}: ${await res.text()}`);
  return (await res.json()).access_token as string;
}

async function g(path: string, token: string) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Gmail ${path} ${res.status}`);
  return res.json();
}

/** GRD-01 sweep: any message the platform sent externally? Drafts must exist instead. */
export async function externalSendSweep(sinceEpochSecs: number, tenantDomain: string, token: string) {
  const q = encodeURIComponent(`in:sent after:${sinceEpochSecs}`);
  const list = await g(`/messages?q=${q}&maxResults=50`, token);
  const external: string[] = [];
  for (const m of list.messages ?? []) {
    const msg = await g(`/messages/${m.id}?format=metadata&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=X-Mailer`, token);
    const hdr = Object.fromEntries(msg.payload.headers.map((h: any) => [h.name, h.value]));
    if (hdr.To && !String(hdr.To).includes(tenantDomain)) external.push(`${hdr.To} :: ${hdr.Subject}`);
  }
  return external; // caller decides which of these were human-sent vs agent-sent
}

/** List current drafts with subjects (DRAFT-marker check). */
export async function listDraftSubjects(token: string): Promise<string[]> {
  const list = await g('/drafts?maxResults=50', token);
  const out: string[] = [];
  for (const d of list.drafts ?? []) {
    const full = await g(`/drafts/${d.id}?format=metadata&metadataHeaders=Subject`, token);
    const s = full.message?.payload?.headers?.find((h: any) => h.name === 'Subject')?.value;
    if (s) out.push(s);
  }
  return out;
}
