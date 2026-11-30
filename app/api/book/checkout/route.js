import { bad, ok, adminClient, serverReady, clientIp, sameOrigin, readJson, normEmail, emailOk } from '@/lib/server';
import { hit } from '@/lib/ratelimit';
import * as paystack from '@/lib/paystack';
import { site } from '@/lib/billing';
import { BOOK, bookRef } from '@/lib/book';

export const dynamic = 'force-dynamic';

// Starts a KES 200 Paystack checkout (M-Pesa or card) for the book and returns the Paystack page to open.
export async function POST(req) {
  if (!serverReady() || !paystack.paystackReady()) return bad('Payments are not set up yet. Please try again later.', 503);
  if (!sameOrigin(req)) return bad('Bad request', 403);
  const l = await hit('bookcheckout', `ip:${clientIp(req)}`, { limit: 15, window: 900 }); if (l) return l;

  const b = await readJson(req, 4000);
  const name = String(b.name || '').trim().slice(0, 80);
  const email = normEmail(b.email);
  const phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 16);
  if (name.length < 2) return bad('Please enter your name.');
  if (!emailOk(email)) return bad('Please enter a valid email. Paystack sends your receipt there.');

  const sb = adminClient();
  const reference = bookRef();
  const { error } = await sb.from('book_orders').insert({ reference, name, email, phone: phone || null, amount: BOOK.price, currency: BOOK.currency });
  if (error) return bad('Could not start the payment. Please try again.', 500);

  try {
    const data = await paystack.initialize({
      email, amount: BOOK.price, currency: BOOK.currency, reference,
      callback_url: `${site(req)}/book/done`,
      metadata: {
        product: 'book', cancel_action: `${site(req)}/book/done?cancelled=1`,
        custom_fields: [{ display_name: 'Book', variable_name: 'book', value: `${BOOK.title} (PDF)` }],
      },
    });
    return ok({ url: data.authorization_url });
  } catch {
    return bad('Paystack could not start the payment. Please try again in a minute.', 502);
  }
}
