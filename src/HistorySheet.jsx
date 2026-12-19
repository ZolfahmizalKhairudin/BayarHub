import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Plus, ScanQrCode, Trash2, Users, X } from 'lucide-react';
import { CURRENCIES } from './lib/currencies.js';
import { computeSplit, formatMoney } from './lib/split.js';
import { settlement } from './lib/settle.js';

const dateFmt = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function HistorySheet({ open, withForm = false, onClose, bills, currentId, current, currentTotal, groups, onOpen, onNew, onDelete, onOpenGroup, onStartGroup, onScanQr }) {
  const ref = useRef(null);
  const [form, setForm] = useState(null); // { name, currency, withBill } while starting a group
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const canAdd = currentId && currentTotal > 0 && !current?.groupCode;

  useEffect(() => {
    if (!open) {
      setForm(null);
      setErr('');
    } else if (withForm) startForm();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const startForm = () =>
    setForm({
      name: canAdd ? current.name.trim() : '',
      currency: current?.convertTo || current?.currency || 'MYR',
      withBill: false, // start with just you unless you choose to bring this bill and its people
      // Friends will see this name, so "Me" won't do.
      me: /^me$/i.test(current?.people[0]?.name.trim() ?? '') ? '' : current?.people[0]?.name.trim() ?? '',
    });
  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.me.trim() || busy) return;
    setBusy(true);
    setErr('');
    try {
      await onStartGroup({ ...form, name: form.name.trim(), me: form.me.trim() });
    } catch (e2) {
      setErr(e2.message || 'Could not start the group. Try again.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const sorted = [...bills].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sheet-h"
    >
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="sheet-h">Saved bills</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <button className="btn primary md full" onClick={onNew}>
          <Plus size={18} /> New bill, same people
        </button>
        {form ? (
          <form className="group-form" onSubmit={submit}>
            <h3>Start a group</h3>
            <p className="hint left">For a trip or a house: add bills over time, and everyone sees one running total of who pays whom. You&rsquo;re the leader.</p>
            <label className="field">
              <span>Group name</span>
              <input className="text-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bangkok trip" maxLength={60} autoFocus />
            </label>
            <label className="field">
              <span>Your name</span>
              <input className="text-field" value={form.me} onChange={(e) => setForm({ ...form, me: e.target.value })} placeholder="So friends know who you are" maxLength={30} autoComplete="given-name" />
            </label>
            <label className="field">
              <span>Settle up in</span>
              <select className="text-field" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </label>
            {canAdd && (
              <label className="check-row">
                <input type="checkbox" checked={form.withBill} onChange={(e) => setForm({ ...form, withBill: e.target.checked })} />
                <span>
                  Add the open bill, <strong>{current.name.trim() || 'Untitled bill'}</strong>, and its people
                </span>
              </label>
            )}
            {err && (
              <p className="form-err" role="alert">
                {err}
              </p>
            )}
            <div className="btn-row">
              <button type="button" className="btn secondary md" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button className="btn primary md" disabled={!form.name.trim() || !form.me.trim() || busy}>
                {busy ? 'Starting…' : 'Start group'}
              </button>
            </div>
          </form>
        ) : (
          <div className="btn-row gap-top">
            <button className="btn secondary md" onClick={startForm}>
              <Users size={18} /> Start a group
            </button>
            <button className="btn secondary md" onClick={onScanQr}>
              <ScanQrCode size={18} /> Join with QR
            </button>
          </div>
        )}
        {groups.length > 0 && (
          <>
            <h3 className="list-h">Groups</h3>
            <ul className="bill-list">
              {groups.map((g) => (
                <li key={g.code} className="bill-row">
                  <button className="bill-open" onClick={() => onOpenGroup(g.code)}>
                    <span className="bill-title">{g.name}</span>
                    <span className="bill-sub">
                      {g.token ? 'You lead this group' : 'Member'}
                      {g.currency ? ` · ${g.currency}` : ''}
                    </span>
                    <span className="bill-total">
                      <ChevronRight size={18} aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <h3 className="list-h">Bills</h3>
          </>
        )}
        <ul className="bill-list">
          {sorted.map((b) => {
            const s = computeSplit(b);
            const names = b.people.map((p) => p.name.trim()).filter(Boolean);
            const st = settlement(b, s);
            const owing = !b.groupCode && st.payer >= 0 && st.owed > 0 ? (st.outstanding > 0 ? `${formatMoney(st.outstanding, b.currency)} owed` : 'Settled') : '';
            return (
              <li key={b.id} className={b.id === currentId ? 'bill-row current' : 'bill-row'}>
                <button className="bill-open" onClick={() => onOpen(b.id)}>
                  <span className="bill-title">{b.name.trim() || 'Untitled bill'}</span>
                  <span className="bill-sub">
                    {b.groupCode ? `${groups.find((g) => g.code === b.groupCode)?.name ?? 'Group'} · ` : ''}
                    {dateFmt.format(b.updatedAt)} · {b.people.length} {b.people.length === 1 ? 'person' : 'people'}
                    {names.length ? ` · ${names.slice(0, 3).join(', ')}${names.length > 3 ? '…' : ''}` : ''}
                  </span>
                  <span className="bill-total">
                    {formatMoney(s.total, b.currency)}
                    {owing && <small className={st.outstanding > 0 ? 'bill-owing' : 'bill-owing done'}>{owing}</small>}
                  </span>
                </button>
                <button
                  className="icon-btn"
                  onClick={() => {
                    if (confirm(`Delete "${b.name.trim() || 'Untitled bill'}"?${b.groupCode && b.groupSynced ? ' It will be taken out of the group too.' : ''}`)) onDelete(b.id);
                  }}
                  aria-label={`Delete ${b.name.trim() || 'untitled bill'}`}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="sheet-note">Bills are saved on this phone. Group bills are shared with the group.</p>
      </div>
    </dialog>
  );
}
