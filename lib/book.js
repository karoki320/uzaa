import { randomBytes } from 'node:crypto';
import * as paystack from '@/lib/paystack';

// Selling the book "It's All GAY" (God, AI, You). Same Paystack account as Uzaa billing,
// but its own references (BK-...) and its own table, so it never touches subscriptions.
export const BOOK = {
  title: "It's All GAY",
  subtitle: 'God, AI, and what they have to do with you',
  author: 'Eugene Karoki',
  price: Number(process.env.BOOK_PRICE || 200),
  currency: 'KES',
  file: process.env.BOOK_FILE || 'its-all-gay.pdf',
  bucket: 'books',
  maxDownloads: 10,
  linkDays: 30,
};

export const bookRef = () => `BK-${Date.now().toString(36)}-${randomBytes(5).toString('hex')}`.toUpperCase();
export const isBookRef = (r) => /^BK-[A-Z0-9]{6,12}-[A-F0-9]{10}$/.test(String(r || ''));

/** Ask Paystack about a book payment and mark the order paid if it went through. Safe to call many times. */
export async function settleBook(sb, reference) {
  const { data: row } = await sb.from('book_orders').select('*').eq('reference', reference).maybeSingle();
  if (!row) return { status: 'unknown' };
  if (row.status === 'paid') return { status: 'success', row };
  let tx;
  try { tx = await paystack.verify(reference); } catch (e) { return { status: 'pending', error: e.message }; }
  if (tx.status !== 'success') {
    if (['failed', 'abandoned', 'reversed'].includes(tx.status)) {
      await sb.from('book_orders').update({ status: tx.status === 'abandoned' ? 'abandoned' : 'failed' })
        .eq('reference', reference).eq('status', 'pending');
      return { status: tx.status === 'abandoned' ? 'abandoned' : 'failed', message: tx.gateway_response };
    }
    return { status: 'pending' };
  }
  // Never trust the amount from the browser: it must match what this order asked for.
  if (Number(tx.amount) !== paystack.toCents(row.amount) || tx.currency !== row.currency) {
    return { status: 'failed', message: 'The amount paid does not match the book price. Contact Biziirise with your reference.' };
  }
  const { data: done } = await sb.from('book_orders')
    .update({ status: 'paid', channel: tx.channel || null, paid_at: tx.paid_at || new Date().toISOString() })
    .eq('reference', reference).select('*').maybeSingle();
  return { status: 'success', row: done || row };
}
