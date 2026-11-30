import { bad, ok, adminClient, serverReady, clientIp } from '@/lib/server';
import { hit } from '@/lib/ratelimit';
import { isBookRef, settleBook } from '@/lib/book';

export const dynamic = 'force-dynamic';

// The page Paystack returns to asks how the book payment went. The answer always comes from Paystack.
export async function GET(req) {
  if (!serverReady()) return bad('Server is not set up', 500);
  const ref = new URL(req.url).searchParams.get('reference') || '';
  if (!isBookRef(ref)) return bad('Bad reference');
  const l = await hit('bookverify', `ip:${clientIp(req)}`, { limit: 60, window: 900 }); if (l) return l;
  const r = await settleBook(adminClient(), ref);
  return ok({ status: r.status, name: r.row?.name || '', message: r.message || '' });
}
