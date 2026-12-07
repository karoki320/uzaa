import { NextResponse } from 'next/server';
import { adminClient, serverReady, clientIp, logEvent } from '@/lib/server';
import { hitIp } from '@/lib/ratelimit';
import { readPayToken } from '@/lib/paylink';
import { startCheckout } from '@/lib/billing';

export const dynamic = 'force-dynamic';

// The "Pay now" link in follow-up emails: opens Paystack (M-Pesa or card) for that business, no sign-in needed.
const page = (title, msg) => new NextResponse(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Uzaa</title><body style="font-family:system-ui;background:#CDD9E2;color:#1B2B3A;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px"><div style="max-width:420px;background:#fff;border-radius:18px;padding:24px"><h2 style="margin-top:0">${title}</h2><p>${msg}</p><p>WhatsApp Uzaa on 0141 025 616 and we'll sort it out.</p><a href="/login" style="display:inline-block;padding:12px 18px;border-radius:12px;background:#0B5C87;color:#fff;text-decoration:none;font-weight:700">Sign in to Uzaa</a></div>`,
  { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

export async function GET(req) {
  if (!serverReady()) return page('Not available', 'Payments are not set up right now.');
  if (await hitIp('paylink', req, { limit: 20, window: 900 })) return page('Too many tries', 'Wait a few minutes and open the link again.');
  const id = readPayToken(new URL(req.url).searchParams.get('t'));
  if (!id) return page('This pay link has expired', 'Sign in to Uzaa and open Billing to pay, or ask us for a new link.');
  const sb = adminClient();
  const { data: biz } = await sb.from('businesses').select('id,name,status').eq('id', id).maybeSingle();
  const { data: sub } = await sb.from('subscriptions').select('*').eq('business_id', id).maybeSingle();
  if (!biz || biz.status === 'suspended') return page('Payment not available', 'This account cannot be paid online.');
  if (!sub || !(Number(sub.fee) > 0)) return page('No price set yet', 'Your Uzaa price has not been set up yet.');
  let email = sub.bill_email;
  if (!email) {
    const { data: o } = await sb.from('profiles').select('email').eq('business_id', id).eq('role', 'owner').limit(1).maybeSingle();
    email = o?.email || '';
  }
  try {
    const url = await startCheckout(sb, req, { sub, kind: sub.paid_until || sub.setup_paid ? 'renewal' : 'first', email, saveCard: false });
    await logEvent(sb, 'paylink_opened', { email, ip: clientIp(req), success: true, detail: biz.name });
    return NextResponse.redirect(url, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return page('Could not start the payment', e.message || 'Please try again in a moment.');
  }
}
