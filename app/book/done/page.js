'use client';
import { useEffect, useState } from 'react';
import Logo from '@/components/Logo';

// Paystack sends the buyer back here with ?reference=... (or ?cancelled=1). M-Pesa can take a minute, so we keep checking.
export default function BookDone() {
  const [s, setS] = useState({ state: 'checking' });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('cancelled')) return setS({ state: 'cancelled' });
    const ref = q.get('reference') || q.get('trxref') || '';
    if (!ref) return setS({ state: 'missing' });
    let tries = 0, stop = false;
    const check = async () => {
      tries += 1;
      try {
        const r = await fetch(`/api/book/verify?reference=${encodeURIComponent(ref)}`, { cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        if (j.status === 'success') return setS({ state: 'paid', name: j.name, ref });
        if (j.status === 'failed' || j.status === 'abandoned') return setS({ state: 'failed', msg: j.message, ref });
      } catch {}
      if (stop) return;
      if (tries < 20) setTimeout(check, 4000); else setS({ state: 'slow', ref });
    };
    check();
    return () => { stop = true; };
  }, []);

  return (
    <main className="auth">
      <div className="card" style={{ maxWidth: 460 }}>
        <Logo height={30} />
        {s.state === 'checking' && <><h2>Confirming your payment...</h2><p className="muted">For M-Pesa, approve the request on your phone if you have not yet.</p></>}
        {s.state === 'paid' && (
          <>
            <h2>Thank you{s.name ? `, ${s.name.split(' ')[0]}` : ''}!</h2>
            <p>Your copy of <b>It&apos;s All GAY</b> is ready.</p>
            <a className="btn primary" href={`/api/book/download?reference=${encodeURIComponent(s.ref)}`} style={{ width: '100%', textAlign: 'center' }}>Download the PDF</a>
            <p className="small muted">Bookmark this page: you can download again for 30 days. Reference {s.ref}</p>
          </>
        )}
        {s.state === 'failed' && (
          <>
            <h2>The payment did not go through</h2>
            <p className="muted">{s.msg || 'Nothing was charged.'}</p>
            <a className="btn primary" href="/book" style={{ width: '100%', textAlign: 'center' }}>Try again</a>
          </>
        )}
        {s.state === 'cancelled' && <><h2>Payment cancelled</h2><p className="muted">Nothing was charged.</p><a className="btn" href="/book">Back to the book</a></>}
        {s.state === 'slow' && <><h2>Still waiting for confirmation</h2><p className="muted">If you approved the payment, refresh this page in a few minutes. Do not pay again. Reference {s.ref}.</p></>}
        {s.state === 'missing' && <><h2>Nothing to confirm</h2><a className="btn" href="/book">Back to the book</a></>}
      </div>
    </main>
  );
}
