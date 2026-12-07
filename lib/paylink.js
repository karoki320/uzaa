import { createHmac, timingSafeEqual } from 'node:crypto';

// A pay link for one business, safe to email: anyone holding it can only pay that business's Uzaa bill.
// Signed, no database row needed, and it expires (default 14 days).
const secret = () => process.env.PAYLINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const sign = (s) => createHmac('sha256', secret()).update(`paylink:${s}`).digest('base64url').slice(0, 32);

export function makePayToken(businessId, days = 14) {
  const body = Buffer.from(JSON.stringify({ b: businessId, e: Date.now() + days * 864e5 })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function readPayToken(t) {
  const [body, sig] = String(t || '').split('.');
  if (!body || !sig || body.length > 300) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const v = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!/^[0-9a-f-]{36}$/i.test(v.b) || !(v.e > Date.now())) return null;
    return v.b;
  } catch { return null; }
}
