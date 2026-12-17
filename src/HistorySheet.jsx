import { useEffect, useRef } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { computeSplit, formatMoney } from './lib/split.js';
import { settlement } from './lib/settle.js';

const dateFmt = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function HistorySheet({ open, onClose, bills, currentId, onOpen, onNew, onDelete }) {
  const ref = useRef(null);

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
        <button className="btn primary full" onClick={onNew}>
          <Plus size={18} /> New bill, same people
        </button>
        <ul className="bill-list">
          {sorted.map((b) => {
            const s = computeSplit(b);
            const names = b.people.map((p) => p.name.trim()).filter(Boolean);
            const st = settlement(b, s);
            const owing = st.payer >= 0 && st.owed > 0 ? (st.outstanding > 0 ? `${formatMoney(st.outstanding, b.currency)} owed` : 'Settled') : '';
            return (
              <li key={b.id} className={b.id === currentId ? 'bill-row current' : 'bill-row'}>
                <button className="bill-open" onClick={() => onOpen(b.id)}>
                  <span className="bill-title">{b.name.trim() || 'Untitled bill'}</span>
                  <span className="bill-sub">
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
                    if (confirm(`Delete "${b.name.trim() || 'Untitled bill'}"?`)) onDelete(b.id);
                  }}
                  aria-label={`Delete ${b.name.trim() || 'untitled bill'}`}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="sheet-note">Bills are saved on this phone only.</p>
      </div>
    </dialog>
  );
}
