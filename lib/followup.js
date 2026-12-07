// Follow-up emails to client shops, one wording per group. Plain words, short. Server and admin page share this.
import { PER } from './plans';

export const GROUPS = {
  locked: 'Locked (unpaid)',
  notyet: 'Signed up, not selling yet',
  active: 'Selling',
  pending: 'Waiting for first payment',
};
const first = (n) => String(n || '').trim().split(/\s+/)[0] || 'there';
const title = (s) => String(s || '').trim().replace(/\s+/g, ' ');

/** { subject, lines[], button } for one shop. payUrl may be empty. */
export function followup({ group, name, shop, fee, period, payUrl }) {
  const hi = `Hi ${first(name)},`;
  const s = title(shop);
  const price = fee > 0 ? `KES ${Number(fee).toLocaleString('en-KE')} per ${PER[period] || period}` : '';
  const sign = 'The Uzaa team';
  if (group === 'locked') return {
    subject: `Your Uzaa account for ${s} is paused`,
    lines: [hi, `Your Uzaa account for ${s} is paused because the subscription hasn't been paid. Your products, stock and sales are all safe.`,
      payUrl ? `Tap Pay now below to unlock it. You can pay by M-Pesa or card${price ? ` (${price})` : ''}, and it unlocks as soon as the payment goes through.` : 'To unlock it, sign in at uzaa.co.ke and tap Pay. You can pay by M-Pesa or card, and it unlocks as soon as the payment goes through.',
      "If something stopped you from using Uzaa, just reply to this email or WhatsApp us on 0141 025 616 and we'll help you get set up.", sign],
    button: payUrl ? { label: 'Pay now', url: payUrl } : null,
  };
  if (group === 'notyet' || group === 'pending') return {
    subject: `Let's get ${s} selling on Uzaa`,
    lines: [hi, `Thanks for signing up to Uzaa. We noticed ${s} hasn't started selling much yet, so we'd love to help.`,
      'Most shops are set up in about 15 minutes: add your products, then open Sell and make your first sale. We can also do a quick call and set it up with you.',
      "Reply to this email or WhatsApp us on 0141 025 616 with a good time, and we'll walk you through it.",
      ...(payUrl ? [`When you're ready to keep going, you can pay here by M-Pesa or card${price ? ` (${price})` : ''}.`] : []), sign],
    button: payUrl ? { label: 'Pay for Uzaa', url: payUrl } : null,
  };
  return {
    subject: `How is Uzaa working for ${s}?`,
    lines: [hi, `Thank you for running ${s} on Uzaa. We'd like to hear how it's going. Is there anything slowing you down, or a feature you'd like us to add?`,
      'Just reply to this email. We read every message.',
      ...(payUrl ? [`To renew any time, pay here by M-Pesa or card${price ? ` (${price})` : ''}.`] : []), sign],
    button: payUrl ? { label: 'Renew Uzaa', url: payUrl } : null,
  };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function render(m) {
  const sign = m.lines[m.lines.length - 1];
  const body = m.lines.slice(0, -1);
  const text = [...body, ...(m.button ? [`${m.button.label}: ${m.button.url}`] : []), sign].join('\n\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#1B2B3A;max-width:520px">`
    + body.map((l) => `<p>${esc(l)}</p>`).join('')
    + (m.button ? `<p style="margin:22px 0"><a href="${esc(m.button.url)}" style="background:#0B5C87;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">${esc(m.button.label)}</a></p>` : '')
    + `<p>${esc(sign)}<br><span style="color:#5B6472">uzaa.co.ke · WhatsApp 0141 025 616</span></p></div>`;
  return { text, html };
}
