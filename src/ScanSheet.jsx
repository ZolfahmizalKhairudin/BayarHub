import { useEffect, useRef, useState } from 'react';
import { X, Check, AlertTriangle, RotateCcw, ScanLine } from 'lucide-react';
import { readReceipt, readReceiptAI } from './lib/ocr.js';
import { parseReceipt, effectiveTaxPct, detectCurrency } from './lib/receipt.js';
import { currency } from './lib/currencies.js';
import { formatMoney } from './lib/split.js';

const titleCase = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s);

/**
 * Bottom sheet that reads a receipt photo and lets the user confirm what was found.
 * `file` opens it; `onAdd(result)` receives the accepted items and charges.
 */
export function ScanSheet({ file, code, onClose, onAdd, onRetry }) {
  const ref = useRef(null);
  const [state, setState] = useState({ phase: 'idle' });
  const [picked, setPicked] = useState([]);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (file && !d.open) d.showModal();
    if (!file && d.open) d.close();
  }, [file]);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const url = URL.createObjectURL(file);
    setPreview(url);
    setState({ phase: 'reading', stage: 'Preparing photo', progress: 0 });
    const progress = (p) => !cancelled && setState({ phase: 'reading', ...p });
    // AI first; if it is unavailable (offline, not set up, error), read on the phone.
    readReceiptAI(file, progress)
      .then((r) => ({ r, text: '' }))
      .catch(() =>
        cancelled
          ? Promise.reject()
          : readReceipt(file, progress).then((text) => {
              const found = detectCurrency(text);
              const r = parseReceipt(text, { decimals: currency(found || code).decimals });
              return { r: { ...r, currency: found }, text };
            }),
      )
      .then(({ r, text }) => {
        if (cancelled) return;
        r.items = r.items.map((it) => ({ ...it, name: titleCase(it.name) }));
        r.name = r.name ? titleCase(r.name) : '';
        if (!r.items.length) setState({ phase: 'empty', text });
        else {
          setPicked(r.items.map(() => true));
          setState({ phase: 'review', result: r, pct: effectiveTaxPct(r) });
        }
      })
      .catch(() => !cancelled && setState({ phase: 'error' }));
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file, code]);

  const money = (n) => formatMoney(Math.round(n * 100), state.result?.currency || code);
  const r = state.result;
  const chosen = r ? r.items.filter((_, i) => picked[i]) : [];
  const chosenTotal = chosen.reduce((s, it) => s + it.price * it.qty, 0);
  const receiptSub = r?.subtotal ?? null;
  const matches = receiptSub != null && Math.abs(chosenTotal - receiptSub) < 0.015;

  return (
    <dialog ref={ref} className="sheet scan" onClose={onClose} aria-labelledby="scan-h">
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="scan-h">
            <ScanLine size={20} aria-hidden /> Scan receipt
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {state.phase === 'reading' && (
          <div className="scan-reading" aria-live="polite">
            {preview && <img className="scan-thumb" src={preview} alt="Your receipt photo" />}
            <div className="scan-progress">
              <strong>{state.stage}…</strong>
              <div className="bar-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((state.progress ?? 0) * 100)}>
                <div className="bar-fill" style={{ transform: `scaleX(${state.progress ?? 0})` }} />
              </div>
            </div>
          </div>
        )}

        {(state.phase === 'empty' || state.phase === 'error') && (
          <div className="scan-fail">
            <AlertTriangle size={22} aria-hidden />
            <div>
              <strong>{state.phase === 'error' ? 'Couldn’t read this photo' : 'No items found'}</strong>
              <p>
                {state.phase === 'error'
                  ? 'The reader failed to load or the image could not be opened. Check your connection and try again.'
                  : 'Lay the receipt flat in good light, fill the frame with it, and keep the prices in view.'}
              </p>
            </div>
            <button className="btn primary full" onClick={onRetry}>
              <RotateCcw size={18} /> Try another photo
            </button>
          </div>
        )}

        {state.phase === 'review' && r && (
          <>
            <p className="scan-lead">
              Found {r.items.length} item{r.items.length === 1 ? '' : 's'}
              {r.name ? ` from ${r.name}` : ''}. Untick anything that’s wrong; you can edit names and prices after adding.
            </p>
            <ul className="scan-list">
              {r.items.map((it, i) => (
                <li key={i}>
                  <label className={picked[i] ? 'scan-row on' : 'scan-row'}>
                    <input type="checkbox" checked={picked[i]} onChange={() => setPicked((p) => p.map((v, j) => (j === i ? !v : v)))} />
                    <span className="tick" aria-hidden>
                      <span className="swap-ico">
                        <Check size={14} />
                      </span>
                    </span>
                    <span className="scan-name">
                      {it.name}
                      {it.qty > 1 && <em> ×{it.qty}</em>}
                      {it.original && <small>{it.original}</small>}
                    </span>
                    <span className="scan-price">
                      {money(it.price * it.qty)}
                      {it.off > 0 && <small>{money(it.off)} off</small>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <dl className="scan-sum">
              <div>
                <dt>Selected items</dt>
                <dd>{money(chosenTotal)}</dd>
              </div>
              {receiptSub != null && (
                <div className={matches ? 'ok' : 'off'}>
                  <dt>Receipt subtotal</dt>
                  <dd>
                    {matches && <Check size={14} aria-label="matches" />} {money(receiptSub)}
                  </dd>
                </div>
              )}
              {r.service > 0 && (
                <div>
                  <dt>Service charge{r.servicePct ? ` ${r.servicePct}%` : ''}</dt>
                  <dd>{money(r.service)}</dd>
                </div>
              )}
              {r.tax > 0 && (
                <div>
                  <dt>Tax{r.taxPct ? ` ${r.taxPct}%` : ''}</dt>
                  <dd>{money(r.tax)}</dd>
                </div>
              )}
            </dl>
            {receiptSub != null && !matches && (
              <p className="scan-note">Items don’t add up to the receipt subtotal yet. After adding, check the prices or add a missed item.</p>
            )}
            {state.pct != null && (
              <p className="scan-note">
                Tax will be set to <strong>{state.pct}%</strong>
                {r.service > 0 && r.tax > 0 ? ' (service charge and tax combined)' : ''}, shared by what each person ordered.
              </p>
            )}
            <div className="scan-actions">
              <button className="btn secondary" onClick={onRetry}>
                <RotateCcw size={18} /> Retake
              </button>
              <button className="btn primary" disabled={!chosen.length} onClick={() => onAdd({ ...r, items: chosen, pct: state.pct })}>
                Add {chosen.length} item{chosen.length === 1 ? '' : 's'}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
