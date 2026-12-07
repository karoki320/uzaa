// Emails through Resend (the same provider that sends Uzaa's sign-in emails from uzaa.co.ke).
// Needs RESEND_API_KEY in Vercel. EMAIL_FROM and EMAIL_REPLY_TO are optional.
export const resendReady = () => Boolean(process.env.RESEND_API_KEY);
export const FROM = () => process.env.EMAIL_FROM || 'Uzaa <hello@uzaa.co.ke>';
export const REPLY_TO = () => process.env.EMAIL_REPLY_TO || 'biziirise@gmail.com';

export async function sendEmail({ to, subject, text, html }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM(), to: [to], reply_to: REPLY_TO(), subject, text, html }),
    cache: 'no-store',
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || `Resend refused the email (${r.status})`);
  return j.id;
}
