'use client';
import { useEffect, useState } from 'react';
import { post } from '@/lib/api';
import Modal from './Modal';
import { GROUPS } from '@/lib/followup';

// Admin: email client shops a follow-up through Resend, worded for their situation, with a Pay link.
export default function AdminFollowUp() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [pick, setPick] = useState({});
  const [prev, setPrev] = useState(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);

  const load = async () => {
    const r = await fetch('/api/admin/followup', { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(j.error || 'Could not load the shops');
    setD(j); setPick(Object.fromEntries(j.shops.map((s) => [s.id, s.pick])));
  };
  useEffect(() => { load(); }, []);

  async function preview(s) {
    setPrev({ s, loading: true });
    const r = await post('/api/admin/followup', { ids: [s.id], preview: true });
    setPrev(r.ok ? { s, ...r.data } : { s, error: r.data.error });
  }
  async function send() {
    const ids = Object.keys(pick).filter((k) => pick[k]);
    if (!ids.length) return;
    if (!window.confirm(`Send the follow-up email to ${ids.length} shop${ids.length > 1 ? 's' : ''}?`)) return;
    setBusy(true); setErr(''); setRes(null);
    const r = await post('/api/admin/followup', { ids });
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || 'Could not send');
    setRes(Object.fromEntries(r.data.results.map((x) => [x.id, x])));
  }

  if (err && !d) return <div className="err">{err}</div>;
  if (!d) return <p className="muted">Loading...</p>;
  const chosen = Object.values(pick).filter(Boolean).length;
  const order = ['locked', 'notyet', 'active', 'pending', 'skip'];
  return (
    <div>
      <div className="note small">
        Sent from {d.from}. Replies go to {d.reply_to}. Locked shops get a Pay now button; the others get a pay link too. Links work for 14 days.
        {!d.ready && <><br /><b>Not ready:</b> add RESEND_API_KEY in Vercel (project uzaapos) and redeploy.</>}
      </div>
      {order.map((g) => {
        const rows = d.shops.filter((s) => s.group === g);
        if (!rows.length) return null;
        return (
          <div className="card" key={g}>
            <div className="card-head"><h3>{GROUPS[g] || 'Other'} ({rows.length})</h3></div>
            {rows.map((s) => (
              <label className="lrow" key={s.id} style={{ cursor: 'pointer' }}>
                <input type="checkbox" checked={!!pick[s.id]} onChange={(e) => setPick({ ...pick, [s.id]: e.target.checked })} style={{ width: 20, height: 20 }} />
                <span className="grow2">
                  <b style={{ fontSize: 14 }}>{s.shop}</b>
                  <span>{s.owner} · {s.email}</span>
                  <span>{s.products} products · {s.sales} sales{s.last_sale ? ` · last ${s.last_sale}` : ''}{s.paid_until ? ` · paid to ${s.paid_until}` : ''}</span>
                </span>
                {res?.[s.id] ? <span className={res[s.id].ok ? 'badge' : 'err small'}>{res[s.id].ok ? 'Sent' : res[s.id].error}</span>
                  : <button type="button" className="btn small" onClick={(e) => { e.preventDefault(); preview(s); }}>Preview</button>}
              </label>
            ))}
          </div>
        );
      })}
      {err && <div className="err">{err}</div>}
      <button className="btn primary" style={{ width: '100%' }} disabled={busy || !chosen || !d.ready} onClick={send}>
        {busy ? 'Sending...' : `Send to ${chosen} shop${chosen === 1 ? '' : 's'}`}
      </button>
      {prev && (
        <Modal title={prev.s.shop} onClose={() => setPrev(null)}>
          {prev.loading ? <p className="muted">Loading...</p> : prev.error ? <div className="err">{prev.error}</div> : (
            <>
              <p className="small muted" style={{ marginTop: 0 }}>To {prev.s.email}</p>
              <p><b>{prev.subject}</b></p>
              <div className="card" style={{ whiteSpace: 'pre-wrap', fontSize: 14 }}>{prev.text}</div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
