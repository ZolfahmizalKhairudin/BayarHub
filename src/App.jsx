import { useEffect, useMemo, useRef, useState } from 'react';
import { History, Plus, Minus, X, Share2, Users, Trash2, ChevronDown, AlertTriangle, Check, RefreshCw, ArrowRightLeft, Camera, ImageUp } from 'lucide-react';
import { computeSplit, convertSplit, formatMoney, toCents } from './lib/split.js';
import { CURRENCIES, QUICK_CONVERT, currency } from './lib/currencies.js';
import { useRates } from './lib/rates.js';
import { useBills, uid } from './lib/store.js';
import { Guilloche } from './Guilloche.jsx';
import { HistorySheet } from './HistorySheet.jsx';
import { ScanSheet } from './ScanSheet.jsx';

const NOTE_COLORS = ['blue', 'green', 'red', 'orange', 'teal', 'purple'];
const TAX_PRESETS = ['0', '6', '8', '10'];

export const noteColor = (i) => `var(--note-${NOTE_COLORS[i % NOTE_COLORS.length]})`;
export const displayName = (p, i) => p.name.trim() || `Person ${i + 1}`;
const cleanMoney = (v) => v.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d{2})\d+/, '$1');

export default function App() {
  const { bills, current: bill, updateBill, createBill, openBill, deleteBill } = useBills();
  const split = useMemo(() => computeSplit(bill), [bill]);
  const cur = currency(bill.currency).code;
  const fmt = (c, o) => formatMoney(c, cur, o);
  const convertTo = bill.convertTo && bill.convertTo !== cur ? bill.convertTo : '';
  const rates = useRates(cur, !!convertTo);
  const rate = convertTo && rates.data?.base === cur ? rates.data.rates[convertTo] : undefined;
  const conv = useMemo(() => (rate ? convertSplit(split, rate, convertTo) : null), [split, rate, convertTo]);
  const itemsSubtotal = useMemo(() => bill.items.reduce((s, it) => s + toCents(it.price) * (it.qty || 1), 0), [bill.items]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [scanFile, setScanFile] = useState(null);
  const cameraRef = useRef(null);
  const uploadRef = useRef(null);
  const lastPicker = useRef('camera');
  const focusRef = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (focusRef.current) {
      document.getElementById(focusRef.current)?.focus();
      focusRef.current = null;
    }
  });

  const set = (patch) => updateBill((b) => ({ ...b, ...patch }));
  const setPerson = (id, patch) => updateBill((b) => ({ ...b, people: b.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const addPerson = () => {
    const id = uid();
    focusRef.current = `person-${id}`;
    updateBill((b) => ({ ...b, people: [...b.people, { id, name: '' }] }));
  };
  const removePerson = (id) =>
    updateBill((b) => ({
      ...b,
      people: b.people.filter((p) => p.id !== id),
      items: b.items.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((x) => x !== id) })),
    }));
  const setItem = (id, patch) => updateBill((b) => ({ ...b, items: b.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addItem = () => {
    const id = uid();
    focusRef.current = `item-${id}`;
    updateBill((b) => ({ ...b, items: [...b.items, { id, name: '', price: '', qty: 1, sharedBy: [] }] }));
  };
  const removeItem = (id) => updateBill((b) => ({ ...b, items: b.items.filter((it) => it.id !== id) }));
  const toggleOwner = (item, pid) =>
    setItem(item.id, {
      sharedBy: item.sharedBy.includes(pid) ? item.sharedBy.filter((x) => x !== pid) : [...item.sharedBy, pid],
    });
  const toggleAll = (item) => {
    const all = bill.people.every((p) => item.sharedBy.includes(p.id));
    setItem(item.id, { sharedBy: all ? [] : bill.people.map((p) => p.id) });
  };

  const pickPhoto = (kind) => {
    lastPicker.current = kind;
    (kind === 'camera' ? cameraRef : uploadRef).current?.click();
  };
  const onPhoto = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setScanFile(f);
  };
  const addScanned = (r) => {
    const sub = r.items.reduce((s, it) => s + it.price * it.qty, 0);
    updateBill((b) => ({
      ...b,
      name: b.name.trim() ? b.name : r.name || b.name,
      items: [
        ...b.items,
        ...r.items.map((it) => ({
          id: uid(),
          name: it.name,
          price: it.price.toFixed(currency(b.currency).decimals === 0 ? 0 : 2),
          qty: it.qty,
          sharedBy: [],
        })),
      ],
      taxRate: r.pct != null ? String(r.pct) : b.taxRate,
      equalAmount: b.mode === 'equal' ? (r.subtotal ?? sub).toFixed(2) : b.equalAmount,
    }));
    setScanFile(null);
    setToast(
      bill.mode === 'equal'
        ? `Bill amount and tax filled from the receipt.`
        : `Added ${r.items.length} item${r.items.length === 1 ? '' : 's'}. Now tap who had each one.`,
    );
  };

  const share = async () => {
    const text = shareText(bill, split, conv, rates.data);
    try {
      if (navigator.share) {
        await navigator.share({ title: bill.name || 'BayarHub split', text });
        return;
      }
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setToast('Split copied. Paste it in your group chat.');
    } catch {
      setToast('Could not copy. Long-press the totals to copy them.');
    }
  };

  const canShare = split.total > 0 && bill.people.length > 0;

  return (
    <div className="app">
      <header className="shell">
        <div className="shell-top">
          <span className="logo" role="img" aria-label="BayarHub">
            <span aria-hidden>Bayar</span>
            <span className="hub" aria-hidden>
              hub
            </span>
          </span>
          <button className="icon-btn on-shell" onClick={() => setHistoryOpen(true)} aria-label="Saved bills">
            <History size={20} />
          </button>
        </div>
        <input
          className="bill-name"
          value={bill.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Name this bill"
          aria-label="Bill name"
          maxLength={60}
        />
        <div className="grand">
          <Amount cents={split.total} code={cur} className="grand-total" />
          <span className="grand-meta">
            {fmt(split.subtotal)} + {Number(bill.taxRate) || 0}% tax {fmt(split.tax)}
          </span>
          {conv && (
            <span className="grand-conv">
              <ArrowRightLeft size={14} aria-hidden /> ≈ {formatMoney(conv.total, convertTo)}
            </span>
          )}
        </div>
        {bill.people.length > 0 && (
          <ul className="strip" aria-label="Who pays what, summary">
            {bill.people.map((p, i) => (
              <li key={p.id}>
                <a className="mini" href={`#note-${p.id}`} style={{ '--c': noteColor(i) }}>
                  <span className="mini-name">{displayName(p, i)}</span>
                  <span className="mini-total">
                    {fmt(split.people[i].total)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      <main className="content">
        <div className="segmented" role="group" aria-label="Split method">
          {[
            ['items', 'By item'],
            ['equal', 'Equally'],
          ].map(([m, label]) => (
            <button key={m} aria-pressed={bill.mode === m} className={bill.mode === m ? 'seg on' : 'seg'} onClick={() => set({ mode: m })}>
              {label}
            </button>
          ))}
        </div>

        <section className="panel" aria-labelledby="people-h">
          <div className="panel-head">
            <h2 id="people-h">
              <Users size={18} aria-hidden /> People <span className="count">{bill.people.length}</span>
            </h2>
          </div>
          <ul className="people">
            {bill.people.map((p, i) => (
              <li key={p.id} className="chip" style={{ '--c': noteColor(i) }}>
                <input
                  id={`person-${p.id}`}
                  value={p.name}
                  size={Math.max(3, (p.name || `Person ${i + 1}`).length)}
                  onChange={(e) => setPerson(p.id, { name: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && addPerson()}
                  placeholder={`Person ${i + 1}`}
                  aria-label={`Name of person ${i + 1}`}
                  maxLength={30}
                  enterKeyHint="next"
                />
                {bill.people.length > 1 && (
                  <button className="chip-x" onClick={() => removePerson(p.id)} aria-label={`Remove ${displayName(p, i)}`}>
                    <X size={16} strokeWidth={2.5} />
                  </button>
                )}
              </li>
            ))}
            <li>
              <button className="chip add" onClick={addPerson}>
                <Plus size={18} /> Person
              </button>
            </li>
          </ul>
        </section>

        {bill.mode === 'equal' ? (
          <section className="panel" aria-labelledby="amount-h">
            <div className="panel-head">
              <h2 id="amount-h">Bill amount</h2>
              <span className="hint">before tax</span>
            </div>
            <label className="money-field big">
              <span>{currency(cur).symbol}</span>
              <input
                inputMode="decimal"
                value={bill.equalAmount}
                onChange={(e) => set({ equalAmount: cleanMoney(e.target.value) })}
                placeholder="0.00"
                aria-label={`Bill amount before tax, in ${currency(cur).name}`}
              />
            </label>
            <div className="scan-btns compact">
              <button className="scan-btn alt" onClick={() => pickPhoto('camera')}>
                <Camera size={18} aria-hidden /> Scan
              </button>
              <button className="scan-btn alt" onClick={() => pickPhoto('upload')}>
                <ImageUp size={18} aria-hidden /> Upload
              </button>
            </div>
            {bill.items.length > 0 && (
              <button className="link-btn" onClick={() => set({ equalAmount: (itemsSubtotal / 100).toFixed(2) })}>
                Use item total ({fmt(itemsSubtotal)})
              </button>
            )}
          </section>
        ) : (
          <section className="panel" aria-labelledby="items-h">
            <div className="panel-head">
              <h2 id="items-h">Items</h2>
              <span className="hint">tap who had it</span>
            </div>
            <div className="scan-btns">
              <button className="scan-btn" onClick={() => pickPhoto('camera')}>
                <Camera size={20} aria-hidden /> Scan receipt
              </button>
              <button className="scan-btn alt" onClick={() => pickPhoto('upload')}>
                <ImageUp size={20} aria-hidden /> Upload photo
              </button>
            </div>
            {bill.items.length === 0 && (
              <div className="empty">
                <p>Scan the receipt, or add each dish yourself. Then tap the people who shared it.</p>
              </div>
            )}
            <ul className="items">
              {bill.items.map((it) => {
                const line = toCents(it.price) * (it.qty || 1);
                const unassigned = it.sharedBy.length === 0 && line > 0;
                const allOn = bill.people.length > 0 && bill.people.every((p) => it.sharedBy.includes(p.id));
                return (
                  <li key={it.id} className={unassigned ? 'item warn' : 'item'} id={`row-${it.id}`}>
                    <div className="item-main">
                      <input
                        id={`item-${it.id}`}
                        className="item-name"
                        value={it.name}
                        onChange={(e) => setItem(it.id, { name: e.target.value })}
                        placeholder="Item name"
                        aria-label="Item name"
                        maxLength={50}
                      />
                      <label className="money-field">
                        <span>{currency(cur).symbol}</span>
                        <input
                          inputMode="decimal"
                          value={it.price}
                          onChange={(e) => setItem(it.id, { price: cleanMoney(e.target.value) })}
                          placeholder="0.00"
                          aria-label={`Price of ${it.name || 'item'}`}
                        />
                      </label>
                    </div>
                    <div className="item-sub">
                      <div className="qty" role="group" aria-label="Quantity">
                        <button className="icon-btn subtle" onClick={() => setItem(it.id, { qty: Math.max(1, (it.qty || 1) - 1) })} disabled={(it.qty || 1) <= 1} aria-label="Decrease quantity">
                          <Minus size={16} />
                        </button>
                        <span className="qty-n" aria-live="polite">
                          ×{it.qty || 1}
                        </span>
                        <button className="icon-btn subtle" onClick={() => setItem(it.id, { qty: Math.min(99, (it.qty || 1) + 1) })} aria-label="Increase quantity">
                          <Plus size={16} />
                        </button>
                      </div>
                      <span className="line-total">{fmt(line)}</span>
                      <button className="icon-btn subtle" onClick={() => removeItem(it.id)} aria-label={`Delete ${it.name || 'item'}`}>
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="owners" role="group" aria-label={`Who had ${it.name || 'this item'}`}>
                      <button className={allOn ? 'owner all on' : 'owner all'} aria-pressed={allOn} onClick={() => toggleAll(it)}>
                        All
                      </button>
                      {bill.people.map((p, i) => {
                        const on = it.sharedBy.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            className={on ? 'owner on' : 'owner'}
                            style={{ '--c': noteColor(i) }}
                            aria-pressed={on}
                            onClick={() => toggleOwner(it, p.id)}
                            title={displayName(p, i)}
                          >
                            {on && <Check size={14} strokeWidth={3} aria-hidden />}
                            {displayName(p, i)}
                          </button>
                        );
                      })}
                    </div>
                    {unassigned && <p className="warn-text">Tap who had this item</p>}
                  </li>
                );
              })}
            </ul>
            <button className="add-row" onClick={addItem}>
              <Plus size={18} /> Add item
            </button>
          </section>
        )}

        <section className="panel" aria-labelledby="tax-h">
          <div className="panel-head">
            <h2 id="tax-h">Tax</h2>
            <span className="hint">shared by what each person spent</span>
          </div>
          <div className="tax-row">
            <label className="money-field tax-field">
              <input
                inputMode="decimal"
                value={bill.taxRate}
                onChange={(e) => set({ taxRate: cleanMoney(e.target.value).slice(0, 5) })}
                aria-label="Tax rate in percent"
              />
              <span>%</span>
            </label>
            <div className="presets" role="group" aria-label="Common tax rates">
              {TAX_PRESETS.map((t) => (
                <button key={t} className={String(bill.taxRate) === t ? 'preset on' : 'preset'} aria-pressed={String(bill.taxRate) === t} onClick={() => set({ taxRate: t })}>
                  {t}%
                </button>
              ))}
            </div>
          </div>
        </section>

        <CurrencyPanel
          cur={cur}
          convertTo={convertTo}
          onCurrency={(code) => set({ currency: code, convertTo: bill.convertTo === code ? '' : bill.convertTo })}
          onConvert={(code) => set({ convertTo: code })}
          rates={rates}
          rate={rate}
        />

        <section className="results" aria-labelledby="results-h">
          <h2 id="results-h" className="results-h">
            Who pays what
          </h2>
          {split.unassigned > 0 && bill.mode === 'items' && (
            <button className="alert" onClick={() => document.querySelector('.item.warn')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
              <AlertTriangle size={18} aria-hidden />
              <span>
                {split.unassignedCount} item{split.unassignedCount > 1 ? 's' : ''} ({fmt(split.unassigned)} with tax) not assigned yet. Tap to fix.
              </span>
            </button>
          )}
          <ol className="notes">
            {bill.people.map((p, i) => (
              <Note key={p.id} person={p} index={i} share={split.people[i]} mode={bill.mode} rate={bill.taxRate} fmt={fmt} code={cur} conv={conv && formatMoney(conv.people[i], convertTo)} />
            ))}
          </ol>
          {split.total > 0 && (
            <p className="reconcile">
              {split.unassigned > 0
                ? `Assigned ${fmt(split.total - split.unassigned)} of ${fmt(split.total)}`
                : `Adds up exactly to ${fmt(split.total)}.`}
            </p>
          )}
        </section>
      </main>

      <footer className="bar">
        {bill.mode === 'items' && (
          <button className="btn secondary" onClick={addItem}>
            <Plus size={18} /> Item
          </button>
        )}
        <button className="btn primary" onClick={share} disabled={!canShare}>
          <Share2 size={18} /> Share split
        </button>
      </footer>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
      <input ref={uploadRef} type="file" accept="image/*" hidden onChange={onPhoto} />
      <ScanSheet
        file={scanFile}
        code={cur}
        onClose={() => setScanFile(null)}
        onAdd={addScanned}
        onRetry={() => {
          setScanFile(null);
          setTimeout(() => pickPhoto(lastPicker.current), 50);
        }}
      />

      <HistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        bills={bills}
        currentId={bill.id}
        onOpen={(id) => {
          openBill(id);
          setHistoryOpen(false);
          window.scrollTo({ top: 0 });
        }}
        onNew={() => {
          createBill();
          setHistoryOpen(false);
          window.scrollTo({ top: 0 });
        }}
        onDelete={deleteBill}
      />
    </div>
  );
}

function Note({ person, index, share, mode, rate, fmt, code, conv }) {
  const [open, setOpen] = useState(false);
  const name = displayName(person, index);
  const hasLines = mode === 'items' && share.lines.length > 0;
  return (
    <li className="note" id={`note-${person.id}`} style={{ '--c': noteColor(index) }}>
      <Guilloche seed={index} />
      <button className="note-face" onClick={() => hasLines && setOpen((o) => !o)} aria-expanded={hasLines ? open : undefined} disabled={!hasLines}>
        <span className="note-name">{name}</span>
        <Amount cents={share.total} code={code} className="note-total" />
        {conv && <span className="note-conv">≈ {conv}</span>}
        <span className="note-meta">
          {mode === 'items' ? `${share.lines.length} item${share.lines.length === 1 ? '' : 's'} ${fmt(share.subtotal)}` : `Share ${fmt(share.subtotal)}`} · tax{' '}
          {fmt(share.tax)}
          {hasLines && <ChevronDown size={16} className={open ? 'chev up' : 'chev'} aria-hidden />}
        </span>
      </button>
      {hasLines && open && (
        <ul className="note-lines">
          {share.lines.map((l) => (
            <li key={l.itemId}>
              <span>
                {l.name || 'Item'}
                {l.of > 1 && <em> ÷{l.of}</em>}
              </span>
              <span>{fmt(l.amount, { symbol: false })}</span>
            </li>
          ))}
          <li className="tax-line">
            <span>Tax {Number(rate) || 0}%</span>
            <span>{fmt(share.tax, { symbol: false })}</span>
          </li>
        </ul>
      )}
    </li>
  );
}

/** Figures that re-enter in place when they change (tabular, no layout shift). */
function Amount({ cents, code, className }) {
  const text = formatMoney(cents, code, { symbol: false });
  const len = text.length;
  return (
    <span className={`${className}${len > 12 ? ' xlong' : len > 9 ? ' long' : ''}`}>
      <span className="sr-only">{formatMoney(cents, code)}</span>
      <span className="cur" aria-hidden>
        {currency(code).symbol}
      </span>
      <span className="fig" key={text} aria-hidden>
        {text}
      </span>
    </span>
  );
}

function shareText(bill, split, conv, rateData) {
  const code = currency(bill.currency).code;
  const fmt = (c, o) => formatMoney(c, code, o);
  const lines = [`🧾 ${bill.name.trim() || 'Bill split'}`, ''];
  bill.people.forEach((p, i) => {
    const s = split.people[i];
    lines.push(`${displayName(p, i)}: ${fmt(s.total)}${conv ? ` (≈ ${formatMoney(conv.people[i], conv.currency)})` : ''}`);
    if (bill.mode === 'items' && s.lines.length) {
      s.lines.forEach((l) => lines.push(`   ${l.name || 'Item'}${l.of > 1 ? ` (÷${l.of})` : ''} ${fmt(l.amount, { symbol: false })}`));
      lines.push(`   Tax ${fmt(s.tax, { symbol: false })}`);
    }
  });
  lines.push('', `Subtotal ${fmt(split.subtotal)}`, `Tax ${Number(bill.taxRate) || 0}% ${fmt(split.tax)}`, `Total ${fmt(split.total)}`);
  if (conv) lines.push(`≈ ${formatMoney(conv.total, conv.currency)} at 1 ${code} = ${fmtRate(conv.rate)} ${conv.currency}${rateData?.date ? ` (${rateData.date})` : ''}`);
  if (split.unassigned > 0) lines.push(`(Unassigned ${fmt(split.unassigned)})`);
  lines.push('', 'Split with BayarHub');
  return lines.join('\n');
}

export const fmtRate = (r) => (r >= 100 ? r.toLocaleString('en-MY', { maximumFractionDigits: 2 }) : r >= 1 ? r.toFixed(4) : r.toPrecision(4));

const ratesDate = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });

function CurrencyPanel({ cur, convertTo, onCurrency, onConvert, rates, rate }) {
  const regions = [...new Set(CURRENCIES.map((c) => c.region))];
  const options = (exclude) =>
    regions.map((r) => (
      <optgroup key={r} label={r}>
        {CURRENCIES.filter((c) => c.region === r && c.code !== exclude).map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} · {c.name}
          </option>
        ))}
      </optgroup>
    ));
  const { status, data } = rates;
  const loading = status === 'loading';
  return (
    <section className="panel" aria-labelledby="cur-h">
      <div className="panel-head">
        <h2 id="cur-h">Currency</h2>
        <span className="hint">daily exchange rates</span>
      </div>
      <div className="cur-grid">
        <label className="select-field">
          <span>Receipt in</span>
          <select value={cur} onChange={(e) => onCurrency(e.target.value)}>
            {options()}
          </select>
        </label>
        <label className="select-field">
          <span>Also show in</span>
          <select value={convertTo} onChange={(e) => onConvert(e.target.value)}>
            <option value="">No conversion</option>
            {options(cur)}
          </select>
        </label>
      </div>
      <div className="quick" role="group" aria-label="Quick convert">
        {QUICK_CONVERT.filter((c) => c !== cur).map((c) => (
          <button key={c} className={convertTo === c ? 'preset on' : 'preset'} aria-pressed={convertTo === c} onClick={() => onConvert(convertTo === c ? '' : c)}>
            {c}
          </button>
        ))}
      </div>
      {convertTo && (
        <div className={`rate-line ${status}`} aria-live="polite">
          <div>
            {rate ? (
              <>
                <strong>
                  1 {cur} = {fmtRate(rate)} {convertTo}
                </strong>
                <span>
                  {status === 'stale' ? 'Offline. Using rates from ' : 'Rates of '}
                  {data?.date ? ratesDate.format(new Date(data.date)) : '—'}
                  {data?.source ? ` · ${data.source}` : ''}
                </span>
              </>
            ) : loading ? (
              <strong>Getting latest rate…</strong>
            ) : status === 'error' ? (
              <>
                <strong>Couldn't load rates</strong>
                <span>Check your connection and try again.</span>
              </>
            ) : data && !data.rates?.[convertTo] ? (
              <strong>No rate available for {convertTo}</strong>
            ) : (
              <strong>Getting latest rate…</strong>
            )}
          </div>
          <button className="icon-btn subtle" onClick={rates.refresh} disabled={loading} aria-label="Refresh exchange rate">
            <RefreshCw size={18} className={loading ? 'spin' : ''} />
          </button>
        </div>
      )}
    </section>
  );
}
