'use client';
import { useState } from 'react';
import Logo from '@/components/Logo';

// Public sales page for the book. Pay KES 200 with M-Pesa or card through Paystack, then download the PDF.
export default function BookPage() {
  const [f, setF] = useState({ name: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const buy = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await fetch('/api/book/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({}));
      if (j.url) { window.location.href = j.url; return; }
      setErr(j.error || 'Could not start the payment. Please try again.');
    } catch { setErr('No connection. Please try again.'); }
    setBusy(false);
  };

  return (
    <main className="auth">
      <div className="card" style={{ maxWidth: 520 }}>
        <Logo height={30} />
        <h1 style={{ marginBottom: 4 }}>It&apos;s All <span style={{ color: '#D62828' }}>G</span><span style={{ color: '#E0A800' }}>A</span><span style={{ color: '#1E8E3E' }}>Y</span></h1>
        <p className="muted" style={{ marginTop: 0 }}>God, AI, and what they have to do with you. By Eugene Karoki.</p>
        <p>Plants don&apos;t pray, yet every day they get exactly what they need. Why? Because God set systems.</p>
        <p>At 19, Eugene has failed four businesses and built a fifth that brings order out of chaos for Kenyan businesses. In this honest, conversational book he shows you how to master the storm in your own mind, through visualisation, health and purpose, and then how to use AI to put the repetitive parts of your business on autopilot.</p>
        <p className="muted">Real Kenyan stories. Practical AI prompts. No guru talk.</p>
        <form onSubmit={buy} style={{ display: 'grid', gap: 10, marginTop: 16 }}>
          <input required placeholder="Your name" value={f.name} onChange={set('name')} autoComplete="name" />
          <input required type="email" placeholder="Email (your receipt goes here)" value={f.email} onChange={set('email')} autoComplete="email" />
          <input type="tel" placeholder="M-Pesa phone (optional)" value={f.phone} onChange={set('phone')} autoComplete="tel" />
          {err && <p className="small" style={{ color: 'var(--danger, #c0392b)', margin: 0 }}>{err}</p>}
          <button className="btn primary" disabled={busy} style={{ width: '100%' }}>{busy ? 'Opening Paystack...' : 'Buy the PDF for KES 200'}</button>
        </form>
        <p className="small muted" style={{ marginTop: 12 }}>Pay with M-Pesa or card. Your download opens right after payment.</p>
      </div>
    </main>
  );
}
