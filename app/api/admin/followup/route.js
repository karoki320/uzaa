import { boss } from '@/lib/admin';
import { bad, ok, adminClient, serverReady, sameOrigin, readJson, clientIp, logEvent } from '@/lib/server';
import { resendReady, sendEmail, FROM, REPLY_TO } from '@/lib/resend';
import { makePayToken } from '@/lib/paylink';
import { site } from '@/lib/billing';
import { followup, render } from '@/lib/followup';

export const dynamic = 'force-dynamic';
const QUIET_DAYS = 10;

// Every client shop with its owner, how it is doing, and which follow-up it gets.
async function shops(sb) {
  const [{ data: biz }, { data: owners }, { data: subs }] = await Promise.all([
    sb.from('businesses').select('id,name,status,created_at').order('name'),
    sb.from('profiles').select('business_id,full_name,email,role,active').eq('role', 'owner').eq('active', true),
    sb.from('subscriptions').select('business_id,fee,period,paid_until,trial_ends'),
  ]);
  const out = [];
  for (const b of biz || []) {
    const o = (owners || []).find((x) => x.business_id === b.id);
    if (!o?.email) continue;
    const [{ count: products }, { count: sales }, { data: last }] = await Promise.all([
      sb.from('products').select('id', { count: 'exact', head: true }).eq('business_id', b.id),
      sb.from('sales').select('id', { count: 'exact', head: true }).eq('business_id', b.id),
      sb.from('sales').select('created_at').eq('business_id', b.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    const sub = (subs || []).find((x) => x.business_id === b.id) || {};
    const quiet = !last?.created_at || Date.now() - Date.parse(last.created_at) > QUIET_DAYS * 864e5;
    const group = b.status === 'lapsed' ? 'locked' : b.status === 'pending' ? 'pending' : b.status !== 'active' ? 'skip' : quiet ? 'notyet' : 'active';
    // your own and test accounts start unticked
    const internal = /biziirise|jlawsocials/i.test(o.email) || /\b(test|demo)\b/i.test(b.name);
    out.push({ id: b.id, shop: b.name, status: b.status, group, owner: o.full_name, email: o.email, products: products || 0, sales: sales || 0,
      last_sale: last?.created_at?.slice(0, 10) || null, fee: Number(sub.fee) || 0, period: sub.period || '', paid_until: sub.paid_until || null,
      pick: !internal && group !== 'skip' && group !== 'pending' });
  }
  return out;
}

export async function GET() {
  if (!serverReady()) return bad('Server is not set up', 500);
  const sb = adminClient();
  if (!(await boss(sb))) return bad('Not allowed', 403);
  return ok({ ready: resendReady(), from: FROM(), reply_to: REPLY_TO(), shops: await shops(sb) });
}

// { ids: [...], preview?: true } sends (or previews) the follow-up for each chosen shop.
export async function POST(req) {
  if (!serverReady()) return bad('Server is not set up', 500);
  if (!sameOrigin(req)) return bad('Blocked', 403);
  const sb = adminClient();
  const me = await boss(sb);
  if (!me) return bad('Not allowed', 403);
  const b = await readJson(req);
  const ids = Array.isArray(b.ids) ? b.ids.filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 200) : [];
  if (!ids.length) return bad('Choose at least one shop');
  const all = await shops(sb);
  const msg = (s) => {
    const payUrl = s.fee > 0 ? `${site(req)}/api/paylink?t=${makePayToken(s.id, 14)}` : '';
    return { ...followup({ group: s.group === 'skip' ? 'active' : s.group, name: s.owner, shop: s.shop, fee: s.fee, period: s.period, payUrl }) };
  };
  if (b.preview) {
    const s = all.find((x) => x.id === ids[0]);
    if (!s) return bad('Unknown shop');
    const m = msg(s);
    return ok({ subject: m.subject, ...render(m) });
  }
  if (!resendReady()) return bad('Add RESEND_API_KEY in Vercel (project uzaapos) and redeploy first.');
  const results = [];
  for (const id of ids) {
    const s = all.find((x) => x.id === id);
    if (!s) { results.push({ id, ok: false, error: 'Unknown shop' }); continue; }
    const m = msg(s);
    try {
      await sendEmail({ to: s.email, subject: m.subject, ...render(m) });
      results.push({ id, ok: true });
    } catch (e) { results.push({ id, ok: false, error: e.message }); }
    await new Promise((r) => setTimeout(r, 600));   // Resend allows a couple of emails a second
  }
  await logEvent(sb, 'followup_sent', { email: me.email, ip: clientIp(req), success: true, detail: `${results.filter((r) => r.ok).length}/${ids.length}` });
  return ok({ results });
}
