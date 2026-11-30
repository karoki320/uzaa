import { NextResponse } from 'next/server';
import { bad, adminClient, serverReady, clientIp } from '@/lib/server';
import { hit } from '@/lib/ratelimit';
import { BOOK, isBookRef } from '@/lib/book';

export const dynamic = 'force-dynamic';

// Paid buyers get a 2 minute link to the private PDF. The PDF itself never sits anywhere public.
// Each order can download up to BOOK.maxDownloads times within BOOK.linkDays of paying.
export async function GET(req) {
  if (!serverReady()) return bad('Server is not set up', 500);
  const ref = new URL(req.url).searchParams.get('reference') || '';
  if (!isBookRef(ref)) return bad('Bad reference');
  const l = await hit('bookdownload', `ip:${clientIp(req)}`, { limit: 30, window: 900 }); if (l) return l;

  const sb = adminClient();
  const { data: row } = await sb.from('book_orders').select('status, paid_at, downloads').eq('reference', ref).maybeSingle();
  if (!row || row.status !== 'paid') return bad('This order is not paid yet.', 402);
  if (Date.now() - Date.parse(row.paid_at) > BOOK.linkDays * 864e5) return bad('This download link has expired. Contact Biziirise with your reference.', 410);
  if (row.downloads >= BOOK.maxDownloads) return bad('Download limit reached. Contact Biziirise with your reference.', 429);

  const { data, error } = await sb.storage.from(BOOK.bucket).createSignedUrl(BOOK.file, 120, { download: 'Its-All-GAY-Eugene-Karoki.pdf' });
  if (error || !data?.signedUrl) return bad('The book file is not available right now. Please try again shortly.', 503);
  await sb.from('book_orders').update({ downloads: row.downloads + 1 }).eq('reference', ref);
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
