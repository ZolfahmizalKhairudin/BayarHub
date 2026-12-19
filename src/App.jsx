import { useEffect, useMemo, useRef, useState } from 'react';
import { History, Plus, Minus, X, Share2, Users, Trash2, ChevronDown, AlertTriangle, Check, RefreshCw, ArrowRightLeft, Camera, ImageUp, ScanQrCode, Mic } from 'lucide-react';
import { computeSplit, convertSplit, formatMoney, toCents } from './lib/split.js';
import { CURRENCIES, QUICK_CONVERT, currency } from './lib/currencies.js';
import { fetchRates, useRates } from './lib/rates.js';
import { newBill, useBills, uid } from './lib/store.js';
import { api, applyClaims, billAuth, cachedGroup, lastClaim, forgetGroup, groupEntry, memberList, myGroups, newBillKey, rememberGroup } from './lib/groups.js';
import { groupCodeIn, useRoute } from './lib/route.js';
import { GroupView } from './GroupView.jsx';
import { QrScanSheet } from './QrScanSheet.jsx';
import { Guilloche } from './Guilloche.jsx';
import { HistorySheet } from './HistorySheet.jsx';
import { ScanSheet } from './ScanSheet.jsx';
import { VoiceSheet } from './VoiceSheet.jsx';
import { matchPeople } from './lib/voice.js';
import { renderSplitImage } from './lib/shareImage.js';
import { settlement, settleText } from './lib/settle.js';

const NOTE_COLORS = ['blue', 'green', 'red', 'orange', 'teal', 'purple', 'pink', 'olive'];
const TAX_PRESETS = ['0', '6', '8', '10'];

export const noteColor = (i) => `var(--note-${NOTE_COLORS[i % NOTE_COLORS.length]})`;
export const displayName = (p, i) => p.name.trim() || `Person ${i + 1}`;
const cleanMoney = (v) => v.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1').replace(/(\.\d{2})\d+/, '$1');

/** Who a new item starts with: everyone after "Select all", else nobody. */
function newShare(b) {
  return b.everyone ? { sharedBy: b.people.map((p) => p.id), except: [] } : { sharedBy: [] };
}

/** Add someone to a bill; items under "Select all" take them in too. */
function withPerson(b, person) {
  return {
    ...b,
    people: [...b.people, person],
    items: b.items.map((it) => (it.except ? { ...it, sharedBy: [...it.sharedBy, person.id] } : it)),
  };
}

export default function App() {
  const { bills, current: bill, updateBill, createBill, openBill, deleteBill, putBill, patchBill, deleteWhere } = useBills();
  const [path, navigate] = useRoute();
  const groupCode = groupCodeIn(path);
  const split = useMemo(() => computeSplit(bill), [bill]);
  const st = useMemo(() => settlement(bill, split), [bill, split]);
  // Only people with something to pay get a card (the payer always does).
  const shown = (i) => split.people[i].total > 0 || st.people[i].role === 'payer';
  const anyShown = bill.people.some((_, i) => shown(i));
  const cur = currency(bill.currency).code;
  const fmt = (c, o) => formatMoney(c, cur, o);
  const convertTo = bill.convertTo && bill.convertTo !== cur ? bill.convertTo : '';
  const rates = useRates(cur, !!convertTo);
  const rate = convertTo && rates.data?.base === cur ? rates.data.rates[convertTo] : undefined;
  const conv = useMemo(() => (rate ? convertSplit(split, rate, convertTo) : null), [split, rate, convertTo]);
  const itemsSubtotal = useMemo(() => bill.items.reduce((s, it) => s + toCents(it.price) * (it.qty || 1), 0), [bill.items]);
  const [historyOpen, setHistoryOpen] = useState(false); // false | true | 'form' (open on "Start a group")
  const goRef = useRef(null);
  useEffect(() => {
    const on = (e) => goRef.current?.(e.detail);
    window.addEventListener('bayarhub:go', on);
    return () => window.removeEventListener('bayarhub:go', on);
  }, []);
  const [scanQrOpen, setScanQrOpen] = useState(false);
  const [toast, setToastState] = useState(null);
  const setToast = (text, action) => setToastState(text ? { text, action, id: Date.now() } : null);
  const stripRef = useEdgeFade(bill.people.filter((_, i) => shown(i)).length);
  const [scanFile, setScanFile] = useState(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const cameraRef = useRef(null);
  const uploadRef = useRef(null);
  const lastPicker = useRef('camera');
  const focusRef = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToastState(null), toast.action ? 5000 : 2400);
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
    updateBill((b) => withPerson(b, { id, name: '' }));
  };
  const removePerson = (id) =>
    updateBill((b) => ({
      ...b,
      people: b.people.filter((p) => p.id !== id),
      items: b.items.map((it) => ({
        ...it,
        sharedBy: it.sharedBy.filter((x) => x !== id),
        ...(it.except ? { except: it.except.filter((x) => x !== id) } : {}),
      })),
    }));
  const setItem = (id, patch) => updateBill((b) => ({ ...b, items: b.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  const addItem = () => {
    const id = uid();
    focusRef.current = `item-${id}`;
    updateBill((b) => ({ ...b, items: [...b.items, { id, name: '', price: '', qty: 1, ...newShare(b) }] }));
  };
  const isBlank = (it) => !it.name.trim() && toCents(it.price) === 0;
  const clearItems = () => {
    const prev = bill.items;
    updateBill((b) => ({ ...b, items: [] }));
    setToast(`Cleared ${prev.length} item${prev.length === 1 ? '' : 's'}.`, {
      label: 'Undo',
      run: () => updateBill((b) => ({ ...b, items: [...prev, ...b.items] })),
    });
  };
  // Going to "Equally" after entering or scanning items: carry their total over,
  // unless the user has typed an amount of their own.
  const switchMode = (m) => {
    if (m === bill.mode) return;
    const fill = m === 'equal' && itemsSubtotal > 0 && (!toCents(bill.equalAmount) || bill.equalAuto);
    const amount = (itemsSubtotal / 100).toFixed(2);
    set(fill ? { mode: m, equalAmount: amount, equalAuto: true } : { mode: m });
    if (fill && amount !== bill.equalAmount) setToast(`Bill amount set to ${fmt(itemsSubtotal)} from your items.`);
  };
  // Reverse the two currencies, converting every price at today's rate.
  // Reversing straight back restores the exact original prices.
  const swapSig = (b) => JSON.stringify([b.currency, b.equalAmount, b.items.map((it) => [it.id, it.price])]);
  const swapCurrency = () => {
    if (!convertTo || !rate) return;
    const back = bill.swap && bill.swap.after === swapSig(bill) ? bill.swap.before : null;
    let next;
    if (back) {
      next = {
        ...bill,
        currency: back.currency,
        convertTo: back.convertTo,
        equalAmount: back.equalAmount,
        items: bill.items.map((it) => (it.id in back.prices ? { ...it, price: back.prices[it.id] } : it)),
        swap: null,
      };
    } else {
      const dp = currency(convertTo).decimals;
      const conv = (v) => {
        const n = (toCents(v) / 100) * rate;
        return v === '' || v == null ? v : dp === 0 ? String(Math.round(n)) : n.toFixed(2);
      };
      next = {
        ...bill,
        currency: convertTo,
        convertTo: cur,
        equalAmount: conv(bill.equalAmount),
        items: bill.items.map((it) => ({ ...it, price: conv(it.price) })),
      };
      next.swap = {
        before: {
          currency: cur,
          convertTo,
          equalAmount: bill.equalAmount,
          prices: Object.fromEntries(bill.items.map((it) => [it.id, it.price])),
        },
        after: swapSig(next),
      };
    }
    const prev = bill;
    updateBill(() => next);
    setToast(back ? `Back to ${next.currency} prices.` : `Prices converted to ${next.currency} at 1 ${cur} = ${fmtRate(rate)} ${convertTo}.`, {
      label: 'Undo',
      run: () => updateBill(() => prev),
    });
  };
  const clearAmount = () => {
    const prev = { equalAmount: bill.equalAmount, items: bill.items };
    updateBill((b) => ({ ...b, equalAmount: '', equalAuto: false, items: [] }));
    setToast('Cleared the bill amount.', {
      label: 'Undo',
      run: () => updateBill((b) => ({ ...b, equalAmount: prev.equalAmount, items: [...prev.items, ...b.items] })),
    });
  };
  const removeItem = (id) => updateBill((b) => ({ ...b, items: b.items.filter((it) => it.id !== id) }));
  // In "All except" mode the item keeps the list of who's left out, so people added later count in.
  const toggleOwner = (item, pid) => {
    const had = item.sharedBy.includes(pid);
    const sharedBy = had ? item.sharedBy.filter((x) => x !== pid) : [...item.sharedBy, pid];
    setItem(item.id, item.except ? { sharedBy, except: bill.people.map((p) => p.id).filter((id) => !sharedBy.includes(id)) } : { sharedBy });
  };
  const toggleAll = (item) => {
    const ids = bill.people.map((p) => p.id);
    const all = ids.every((id) => item.sharedBy.includes(id));
    const sharedBy = all ? [] : ids;
    setItem(item.id, item.except ? { sharedBy, except: ids.filter((id) => !sharedBy.includes(id)) } : { sharedBy });
  };
  // Bill-wide "Select all": everyone is on every item (and new ones), then untick whoever didn't have something.
  // "Unselect all" clears every item again.
  const toggleEveryone = () =>
    updateBill((b) =>
      b.everyone
        ? { ...b, everyone: false, items: b.items.map(({ except, ...it }) => ({ ...it, sharedBy: [] })) }
        : { ...b, everyone: true, items: b.items.map((it) => ({ ...it, sharedBy: b.people.map((p) => p.id), except: [] })) },
    );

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
    // The receipt's currency becomes the bill's, if nothing in another currency is there yet.
    const found = r.currency && r.currency !== bill.currency ? r.currency : null;
    const untouched = !bill.items.some((it) => !isBlank(it)) && !toCents(bill.equalAmount);
    const switchTo = found && untouched ? found : null;
    const dp = currency(switchTo || bill.currency).decimals;
    const fix = (n) => n.toFixed(dp === 0 ? 0 : 2);
    // Spoken orders say who had what: match those names, adding anyone new (not on a group member's bill).
    // "Everyone" is settled last, so it takes in people named further on too.
    updateBill((b) => {
      const people = [...b.people];
      const extra = [];
      const heard = r.items.map((it) => {
        if (!it.who?.length) return null;
        const m = matchPeople(it.who, people);
        if (!memberBill) {
          for (const name of m.unknown) {
            const p = { id: uid(), name };
            extra.push(p);
            people.push(p);
            m.ids.push(p.id);
          }
        }
        return m;
      });
      const all = people.map((p) => p.id);
      const shareOf = (m) => {
        const sharedBy = m?.everyone ? all : m?.ids ?? [];
        if (!sharedBy.length) return newShare({ ...b, people });
        return b.everyone ? { sharedBy, except: all.filter((id) => !sharedBy.includes(id)) } : { sharedBy };
      };
      const items = r.items.map((it, i) => ({ id: uid(), name: it.name, price: it.price > 0 ? fix(it.price) : '', qty: it.qty, ...shareOf(heard[i]) }));
      return {
      ...b,
      ...(switchTo
        ? {
            currency: switchTo,
            // Keep showing the old currency alongside, so people see what it costs at home.
            convertTo: !b.convertTo || b.convertTo === switchTo ? b.currency : b.convertTo,
          }
        : {}),
      // Follow the latest receipt unless the user typed a name of their own.
      ...(r.name && (!b.name.trim() || b.nameAuto) ? { name: r.name, nameAuto: true } : {}),
      // Blank rows left over from manual entry would only get in the way.
      items: [
        // Like adding a person by hand: items under "All" take new people in.
        ...b.items.filter((it) => !isBlank(it)).map((it) => (it.except && extra.length ? { ...it, sharedBy: [...it.sharedBy, ...extra.map((p) => p.id)] } : it)),
        ...items,
      ],
      ...(extra.length ? { people: [...b.people, ...extra] } : {}),
      taxRate: r.pct != null ? String(r.pct) : b.taxRate,
      ...(b.mode === 'equal' ? { equalAmount: fix(r.subtotal ?? sub), equalAuto: true } : {}),
      };
    });
    setScanFile(null);
    setVoiceOpen(false);
    const said = r.items.some((it) => it.who?.length);
    const added =
      bill.mode === 'equal'
        ? 'Bill amount and tax filled from the receipt.'
        : `Added ${r.items.length} item${r.items.length === 1 ? '' : 's'}.${said ? ' Check who had each one.' : ' Now tap who had each one.'}`;
    if (switchTo) setToast(`Receipt is in ${switchTo}, so the bill is now in ${switchTo}. ${added}`);
    else if (found)
      setToast(`This receipt looks like ${found}, but the bill is in ${bill.currency}.`, {
        label: `Use ${found}`,
        run: () => updateBill((b) => ({ ...b, currency: found, convertTo: b.convertTo === found ? '' : b.convertTo })),
      });
    else setToast(added);
  };

  // Pre-draw the share image so the tap can hand it to the share sheet at once
  // (Safari only allows sharing directly inside the tap).
  const imageRef = useRef(null);
  const imageData = () => {
    const css = getComputedStyle(document.documentElement);
    return {
      bill,
      split,
      conv,
      people: bill.people.map((p, i) => ({
        name: displayName(p, i),
        color: css.getPropertyValue(`--note-${NOTE_COLORS[i % NOTE_COLORS.length]}`).trim() || '#888',
      })),
      settle: bill.people.map((_, i) => settleLine(bill, split, i, fmt)),
      settled: bill.people.map((_, i) => st.people[i].settled),
      payer: (() => {
        const pi = bill.people.findIndex((p) => p.id === bill.paidBy);
        return pi >= 0 ? displayName(bill.people[pi], pi) : '';
      })(),
      rateNote: conv && rates.data?.date ? `1 ${cur} = ${fmtRate(conv.rate)} ${conv.currency}, ${rates.data.date}` : '',
    };
  };
  useEffect(() => {
    imageRef.current = null;
    if (!(split.total > 0 && bill.people.length)) return;
    let cancelled = false;
    const t = setTimeout(() => {
      renderSplitImage(imageData())
        .then((blob) => {
          if (!cancelled) imageRef.current = blob;
        })
        .catch(() => {});
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill, split, conv]);

  const share = async () => {
    const text = shareText(bill, split, conv, rates.data);
    const slug = (bill.name.trim() || 'split').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'split';
    let blob = imageRef.current;
    if (!blob) {
      try {
        blob = await renderSplitImage(imageData());
      } catch {
        blob = null;
      }
    }
    const file = blob && new File([blob], `bayarhub-${slug}.png`, { type: 'image/png' });

    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: bill.name.trim() || 'BayarHub split' });
        return;
      } catch (e) {
        if (e?.name === 'AbortError') return;
      }
    }
    // No file sharing here (most desktops): save the picture and copy the text.
    if (file) {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      /* clipboard blocked */
    }
    setToast(file ? (copied ? 'Image saved, and the split text is copied.' : 'Image saved.') : copied ? 'Split copied. Paste it in your group chat.' : 'Could not share this split.');
  };

  const canShare = split.total > 0 && bill.people.length > 0;

  // ---------- groups ----------
  // A group bill is edited here like any other and saved to the group as you type
  // (the leader's phone, or the phone of the member who added the bill).
  const gEntry = bill.groupCode ? groupEntry(bill.groupCode) : null;
  const gAuth = billAuth(gEntry, bill.id);
  // A bill a member added (not the leader) can only use people already in the group.
  const memberBill = !!gAuth?.key;
  const groupOthers = memberBill
    ? memberList(cachedGroup(bill.groupCode) ?? { members: {} }).filter((m) => !bill.people.some((p) => p.id === m.id))
    : [];
  const gSent = useRef('');
  const gFailed = useRef(false);
  // Send the open bill to its group. Returns true once the group has it.
  const pushGroup = async ({ quiet = true } = {}) => {
    if (!gAuth || !gEntry?.currency) return false;
    try {
      let { groupRate } = bill;
      const needRate = bill.currency !== gEntry.currency;
      // Each bill keeps the rate of the day it was made, so balances don't drift.
      if (needRate && bill.groupRateFor !== bill.currency) {
        const data = await fetchRates(bill.currency);
        groupRate = data.rates?.[gEntry.currency];
        if (!groupRate) throw new Error(`no exchange rate from ${bill.currency} to ${gEntry.currency}`);
        patchBill(bill.id, { groupRate, groupRateFor: bill.currency });
      }
      const { groupSynced: _s, updatedAt: _u, swap: _w, groupRateFor: _f, ...rest } = bill;
      const send = { ...rest, groupRate: needRate ? groupRate : null };
      const sig = JSON.stringify(send);
      if (sig !== gSent.current) {
        await api.putBill(bill.groupCode, gAuth, send);
        gSent.current = sig;
      }
      gFailed.current = false;
      if (!bill.groupSynced) patchBill(bill.id, { groupSynced: true });
      return true;
    } catch (e) {
      if (!quiet || !gFailed.current) setToast(e.message ? `Couldn't update the group: ${e.message}` : "Couldn't update the group. Check your connection.");
      gFailed.current = true;
      return false;
    }
  };
  // Saved as you type, too, so nothing is lost if you never tap Update.
  useEffect(() => {
    if (!gAuth || !gEntry?.currency) return;
    if (!(split.total > 0) && !bill.groupSynced) return; // don't fill the group with empty bills
    // A brand-new bill waits for a pause in typing: its first save tells everyone's phone about it.
    const t = setTimeout(() => pushGroup(), bill.groupSynced ? 700 : 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill, gAuth?.token, gAuth?.key, gEntry?.currency]);
  const [updating, setUpdating] = useState(false);
  const updateGroup = async () => {
    setUpdating(true);
    const ok = await pushGroup({ quiet: false });
    setUpdating(false);
    if (ok) {
      setToast(`${gEntry.name ?? 'Group'} updated.`);
      navigate(`/g/${bill.groupCode}`);
    }
  };

  const startGroup = async ({ name, currency: gc, withBill, me }) => {
    const people = bill.people.map((p, i) => ({ id: p.id, name: i === 0 ? me : displayName(p, i) }));
    let send = null;
    let rateFields = {};
    if (withBill) {
      if (bill.currency !== gc) {
        const data = await fetchRates(bill.currency);
        const r = data.rates?.[gc];
        if (!r) throw new Error(`No exchange rate from ${bill.currency} to ${gc}`);
        rateFields = { groupRate: r, groupRateFor: bill.currency };
      }
      send = { ...bill, people, ...rateFields };
    }
    // The group starts with just you. Others join with the QR, or come in on a bill you add.
    const { code, token } = await api.create({ name, currency: gc, members: people.slice(0, 1), bill: send });
    rememberGroup({ code, name, currency: gc, token, me: bill.people[0]?.id });
    if (withBill)
      patchBill(bill.id, {
        people: bill.people.map((p, i) => (i === 0 ? { ...p, name: me } : p)),
        groupCode: code,
        groupSynced: true,
        ...rateFields,
      });
    setHistoryOpen(false);
    navigate(`/g/${code}`);
  };

  const addGroupBill = (group) => {
    const code = group.code ?? groupCode;
    const entry = groupEntry(code);
    const b = newBill(memberList(group).map((m) => ({ id: m.id, name: m.name })));
    // Whoever adds it most likely paid it.
    const me = entry?.me && group.members[entry.me] ? entry.me : '';
    Object.assign(b, { currency: group.currency, groupCode: code, paidBy: me, by: me });
    // A member (not the leader) gets a key that lets only this phone change the bill.
    if (!entry?.token) rememberGroup({ code, keys: { ...(entry?.keys ?? {}), [b.id]: newBillKey() } });
    if (!b.people.length) b.people = newBill().people;
    putBill(b);
    navigate('/');
  };

  const editGroupBill = (gb, group) => {
    const local = bills.find((b) => b.id === gb.id);
    // A copy here is newer than the group's unless it never got sent.
    putBill(local ? { ...local, groupCode: group.code ?? groupCode } : { ...gb, convertTo: '', groupCode: group.code ?? groupCode, groupSynced: true, groupRateFor: gb.groupRate ? gb.currency : undefined });
    navigate('/');
  };

  // Friends tap items they had on the group page. The owner's copy here takes those taps in,
  // and marks how far it got (claimsSeen) so its next save doesn't undo them.
  const takeClaims = (group) => {
    const entry = groupEntry(group.code);
    for (const local of bills) {
      if (local.groupCode !== group.code || !billAuth(entry, local.id)) continue;
      const server = group.bills[local.id];
      const last = server ? lastClaim(server) : 0;
      if (!(last > (local.claimsSeen ?? 0))) continue;
      const merged = applyClaims({ ...local, claims: server.claims, claimsSeen: local.claimsSeen ?? 0 }, group.members);
      patchBill(local.id, { items: merged.items, people: merged.people, claimsSeen: last });
    }
  };

  // Forget a group on this phone, with its bills: they only made sense inside the group.
  const leaveGroup = (code) => {
    forgetGroup(code);
    deleteWhere((b) => b.groupCode === code);
    navigate('/');
  };

  const removeBill = (id) => {
    const b = bills.find((x) => x.id === id);
    const auth = b?.groupCode ? billAuth(groupEntry(b.groupCode), id) : null;
    if (auth && b.groupSynced) api.removeBill(b.groupCode, auth, id).catch(() => setToast("Couldn't remove it from the group."));
    deleteBill(id);
  };

  const toastEl = toast && (
    <div className="toast" role="status" key={toast.id}>
      <span>{toast.text}</span>
      {toast.action && (
        <button
          onClick={() => {
            toast.action.run();
            setToastState(null);
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );

  // The welcome screen's links land here: { detail: 'scan' | 'items' | 'group' | 'history' }.
  goRef.current = (where) => {
    if (where === 'group') return setHistoryOpen('form');
    if (where === 'history') return setHistoryOpen(true);
    if (groupCode) return; // the bill editor isn't on screen behind a group invite
    if (where === 'scan') return pickPhoto('camera');
    if (where === 'items') {
      if (bill.mode !== 'items') switchMode('items');
      setTimeout(() => document.getElementById('items-h')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  };

  const historyEl = (
    <HistorySheet
      open={!!historyOpen}
      withForm={historyOpen === 'form'}
      onClose={() => setHistoryOpen(false)}
      bills={bills}
      currentId={groupCode ? null : bill.id}
      current={bill}
      currentTotal={split.total}
      groups={historyOpen ? myGroups() : []}
      onOpen={(id) => {
        openBill(id);
        setHistoryOpen(false);
        navigate('/');
      }}
      onNew={() => {
        createBill();
        setHistoryOpen(false);
        navigate('/');
      }}
      onDelete={removeBill}
      onOpenGroup={(code) => {
        setHistoryOpen(false);
        navigate(`/g/${code}`);
      }}
      onStartGroup={startGroup}
      onScanQr={() => {
        setHistoryOpen(false);
        setScanQrOpen(true);
      }}
    />
  );

  const qrEl = (
    <QrScanSheet
      open={scanQrOpen}
      onClose={() => setScanQrOpen(false)}
      onFound={(code) => {
        setScanQrOpen(false);
        navigate(`/g/${code}`);
      }}
    />
  );

  if (groupCode)
    return (
      <>
        <GroupView key={groupCode} code={groupCode} navigate={navigate} onAddBill={addGroupBill} onEditBill={editGroupBill} onLeave={leaveGroup} onGroup={takeClaims} setToast={setToast} />
        {toastEl}
        {historyEl}
        {qrEl}
      </>
    );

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
          <span className="shell-actions">
            <button className="icon-btn on-shell" onClick={() => setScanQrOpen(true)} aria-label="Scan a group's QR code" title="Join a group">
              <ScanQrCode size={20} />
            </button>
            <button className="icon-btn on-shell" onClick={() => setHistoryOpen(true)} aria-label="Saved bills">
              <History size={20} />
            </button>
          </span>
        </div>
        <input
          className="bill-name"
          value={bill.name}
          onChange={(e) => set({ name: e.target.value, nameAuto: false })}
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
        {anyShown && (
          <ul className="strip fade-x" ref={stripRef} aria-label="Who pays what, summary">
            {bill.people.map((p, i) => shown(i) && (
              <li key={p.id}>
                <a className={st.people[i].settled ? 'mini settled' : 'mini'} href={`#note-${p.id}`} style={{ '--c': noteColor(i) }}>
                  <span className="mini-name">
                    <span className="dot" aria-hidden />
                    {displayName(p, i)}
                  </span>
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
        {bill.groupCode && (
          <div className="group-banner">
            <Users size={18} aria-hidden />
            <span>
              Part of <strong>{gEntry?.name ?? 'a group'}</strong>
              {!bill.paidBy && split.total > 0 ? '. Pick who paid so it counts.' : ''}
            </span>
            <button
              className="btn secondary md"
              onClick={() => {
                if (gAuth && split.total > 0) pushGroup();
                navigate(`/g/${bill.groupCode}`);
              }}
            >
              Back to group
            </button>
          </div>
        )}
        <div className="segmented" role="group" aria-label="Split method">
          {[
            ['items', 'By item'],
            ['equal', 'Equally'],
          ].map(([m, label]) => (
            <button key={m} aria-pressed={bill.mode === m} className={bill.mode === m ? 'seg on' : 'seg'} onClick={() => switchMode(m)}>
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
                <span className="dot" aria-hidden />
                <input
                  id={`person-${p.id}`}
                  readOnly={memberBill}
                  value={p.name}
                  size={Math.max(3, (p.name || `Person ${i + 1}`).length)}
                  onChange={(e) => setPerson(p.id, { name: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && !memberBill && addPerson()}
                  placeholder={`Person ${i + 1}`}
                  aria-label={`Name of person ${i + 1}`}
                  maxLength={30}
                  enterKeyHint="next"
                />
                {bill.people.length > 1 && (
                  <button className="chip-x" onClick={() => removePerson(p.id)} aria-label={`Remove ${displayName(p, i)}`}>
                    <X size={16} />
                  </button>
                )}
              </li>
            ))}
            {memberBill ? (
              // A member's bill can only include people already in the group.
              groupOthers.map((m) => (
                <li key={m.id}>
                  <button className="chip add" onClick={() => updateBill((b) => withPerson(b, { id: m.id, name: m.name }))}>
                    <Plus size={18} /> {m.name}
                  </button>
                </li>
              ))
            ) : (
              <li>
                <button className="chip add" onClick={addPerson}>
                  <Plus size={18} /> Person
                </button>
              </li>
            )}
          </ul>
        </section>

        {bill.mode === 'equal' ? (
          <section className="panel" aria-labelledby="amount-h">
            <div className="panel-head">
              <h2 id="amount-h">Bill amount</h2>
              {bill.equalAmount || bill.items.length ? (
                <button className="btn ghost md danger" onClick={clearAmount}>
                  <Trash2 size={17} aria-hidden /> Clear all
                </button>
              ) : (
                <span className="hint">before tax</span>
              )}
            </div>
            <div className="btn-row scan-btns">
              <button className={`btn md ${Number(bill.equalAmount) > 0 ? 'secondary' : 'primary'}`} onClick={() => pickPhoto('camera')}>
                <Camera size={18} aria-hidden /> Scan receipt
              </button>
              <button className="btn secondary md" onClick={() => pickPhoto('upload')}>
                <ImageUp size={18} aria-hidden /> Upload photo
              </button>
            </div>
            <label className="money-field big">
              <span>{currency(cur).symbol}</span>
              <input
                inputMode="decimal"
                value={bill.equalAmount}
                onChange={(e) => set({ equalAmount: cleanMoney(e.target.value), equalAuto: false })}
                placeholder="0.00"
                aria-label={`Bill amount before tax, in ${currency(cur).name}`}
              />
            </label>
            {itemsSubtotal > 0 && toCents(bill.equalAmount) !== itemsSubtotal && (
              <button className="link-btn" onClick={() => set({ equalAmount: (itemsSubtotal / 100).toFixed(2), equalAuto: true })}>
                Use item total ({fmt(itemsSubtotal)})
              </button>
            )}
          </section>
        ) : (
          <section className="panel" aria-labelledby="items-h">
            <div className="panel-head">
              <h2 id="items-h">
                Items {bill.items.length > 0 && <span className="count">{bill.items.length}</span>}
              </h2>
              {bill.items.length > 0 ? (
                <button className="btn ghost md danger" onClick={clearItems}>
                  <Trash2 size={17} aria-hidden /> Clear all
                </button>
              ) : (
                <span className="hint">tap who had it</span>
              )}
            </div>
            {bill.people.length > 1 && (
              <div className="everyone-row">
                <button className={bill.everyone ? 'owner all on' : 'owner all'} aria-pressed={!!bill.everyone} aria-label="Everyone on every item" onClick={toggleEveryone}>
                  All
                </button>
                <span className="hint">
                  {bill.everyone ? 'Everyone is on every item. Untick who didn\u2019t have one.' : 'Put everyone on every item, then untick the few who didn\u2019t.'}
                </span>
              </div>
            )}
            <div className="btn-row scan-btns">
              <button className={`btn md ${bill.items.length ? 'secondary' : 'primary'}`} onClick={() => pickPhoto('camera')}>
                <Camera size={18} aria-hidden /> Scan receipt
              </button>
              <button className="btn secondary md" onClick={() => pickPhoto('upload')}>
                <ImageUp size={18} aria-hidden /> Upload photo
              </button>
              <button className="btn secondary md square" onClick={() => setVoiceOpen(true)} aria-label="Say the order" title="Say the order">
                <Mic size={18} aria-hidden />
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
                        <button className="icon-btn" onClick={() => setItem(it.id, { qty: Math.max(1, (it.qty || 1) - 1) })} disabled={(it.qty || 1) <= 1} aria-label="Decrease quantity">
                          <Minus size={16} />
                        </button>
                        <span className="qty-n" aria-live="polite">
                          ×{it.qty || 1}
                        </span>
                        <button className="icon-btn" onClick={() => setItem(it.id, { qty: Math.min(99, (it.qty || 1) + 1) })} aria-label="Increase quantity">
                          <Plus size={16} />
                        </button>
                      </div>
                      <span className="line-total">{fmt(line)}</span>
                      <button className="icon-btn" onClick={() => removeItem(it.id)} aria-label={`Delete ${it.name || 'item'}`}>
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
                            className={on ? 'owner on' : it.except ? 'owner out' : 'owner'}
                            style={{ '--c': noteColor(i) }}
                            aria-pressed={on}
                            onClick={() => toggleOwner(it, p.id)}
                            title={displayName(p, i)}
                          >
                            <span className="dot swap-out" aria-hidden />
                            <span className="swap-ico" aria-hidden>
                              <Check size={14} />
                            </span>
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
            <button className="btn ghost md start" onClick={addItem}>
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
          onSwap={swapCurrency}
          rates={rates}
          rate={rate}
        />

        <section className="panel" aria-labelledby="paid-h">
          <div className="panel-head">
            <h2 id="paid-h">Paid by</h2>
            <span className="hint">who paid the bill</span>
          </div>
          <div className="owners paid-owners" role="group" aria-labelledby="paid-h">
            {bill.people.map((p, i) => {
              const on = p.id === bill.paidBy;
              return (
                <button
                  key={p.id}
                  className={on ? 'owner on' : 'owner'}
                  style={{ '--c': noteColor(i) }}
                  aria-pressed={on}
                  onClick={() => set({ paidBy: on ? '' : p.id, settled: [] })}
                >
                  <span className="dot swap-out" aria-hidden />
                  <span className="swap-ico" aria-hidden>
                    <Check size={14} />
                  </span>
                  {displayName(p, i)}
                </button>
              );
            })}
          </div>
        </section>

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
          {!anyShown && (
            <p className="results-empty">
              {bill.mode === 'items' ? 'Tap who had each item and their share shows up here.' : 'Enter the bill amount to see each share.'}
            </p>
          )}
          <ol className="notes">
            {bill.people.map((p, i) => shown(i) && (
              <Note
                key={p.id}
                person={p}
                index={i}
                share={split.people[i]}
                mode={bill.mode}
                rate={bill.taxRate}
                fmt={fmt}
                code={cur}
                conv={conv && formatMoney(conv.people[i], convertTo)}
                settle={settleLine(bill, split, i, fmt, st)}
                owes={st.people[i].role === 'owes' && !bill.groupCode}
                settled={st.people[i].settled}
                onSettled={() =>
                  set({
                    settled: st.people[i].settled
                      ? (bill.settled ?? []).filter((id) => id !== p.id)
                      : [...(bill.settled ?? []), p.id],
                  })
                }
              />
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
        {gAuth ? (
          <>
            <button className="btn secondary square" onClick={share} disabled={!canShare} aria-label="Share split" title="Share split">
              <Share2 size={18} />
            </button>
            <button className="btn primary grow" onClick={updateGroup} disabled={!(split.total > 0) || updating}>
              <RefreshCw size={18} className={updating ? 'spin' : ''} /> {updating ? 'Updating…' : 'Update'}
            </button>
          </>
        ) : (
          <button className="btn primary grow" onClick={share} disabled={!canShare}>
            <Share2 size={18} /> Share split
          </button>
        )}
      </footer>

      {toastEl}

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

      <VoiceSheet open={voiceOpen} people={bill.people} code={cur} onClose={() => setVoiceOpen(false)} onAdd={addScanned} />

      {historyEl}
      {qrEl}
    </div>
  );
}

/** The settle line under person i (see settleText). */
function settleLine(bill, split, i, fmt, st = settlement(bill, split)) {
  if (st.payer < 0) return '';
  return settleText(st, i, displayName(bill.people[st.payer], st.payer), split.total, fmt);
}

function Note({ person, index, share, mode, rate, fmt, code, conv, settle, owes, settled, onSettled }) {
  const [open, setOpen] = useState(false);
  const name = displayName(person, index);
  const hasLines = mode === 'items' && share.lines.length > 0;
  return (
    <li className={settled ? 'note settled' : 'note'} id={`note-${person.id}`} style={{ '--c': noteColor(index) }}>
      <Guilloche seed={index} />
      <button className="note-face" onClick={() => hasLines && setOpen((o) => !o)} aria-expanded={hasLines ? open : undefined} disabled={!hasLines}>
        <span className="note-name">
          <span className="dot" aria-hidden />
          {name}
        </span>
        <Amount cents={share.total} code={code} className="note-total" />
        {conv && <span className="note-conv">≈ {conv}</span>}
        <span className="note-meta">
          {mode === 'items' ? `${share.lines.length} item${share.lines.length === 1 ? '' : 's'} ${fmt(share.subtotal)}` : `Share ${fmt(share.subtotal)}`} · tax{' '}
          {fmt(share.tax)}
          {hasLines && <ChevronDown size={16} className={open ? 'chev up' : 'chev'} aria-hidden />}
        </span>
      </button>
      {settle && (
        <div className="note-settle">
          <span>{settle}</span>
          {owes && (
            <button className={settled ? 'owner settle-tick on' : 'owner settle-tick'} aria-pressed={settled} onClick={onSettled}>
              <span className="swap-ico" aria-hidden>
                <Check size={14} />
              </span>
              Paid back
            </button>
          )}
        </div>
      )}
      {hasLines && open && (
        <ul className="note-lines">
          {share.lines.map((l) => (
            <li key={l.itemId}>
              <span>
                {l.name || 'Item'}
                {l.n > 1 && <em> ×{l.n}</em>}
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
export function Amount({ cents, code, className }) {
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
  const pi = bill.people.findIndex((p) => p.id === bill.paidBy);
  const lines = [`🧾 ${bill.name.trim() || 'Bill split'}`];
  if (pi >= 0) lines.push(`Paid by ${displayName(bill.people[pi], pi)}`);
  lines.push('');
  bill.people.forEach((p, i) => {
    const s = split.people[i];
    const settle = settleLine(bill, split, i, fmt);
    if (!(s.total > 0) && !settle) return; // nothing to pay and not the payer: leave them off
    lines.push(
      `${displayName(p, i)}: ${fmt(s.total)}${conv ? ` (≈ ${formatMoney(conv.people[i], conv.currency)})` : ''}${settle ? ` · ${settle}` : ''}`,
    );
    if (bill.mode === 'items' && s.lines.length) {
      s.lines.forEach((l) => lines.push(`   ${l.name || 'Item'}${l.n > 1 ? ` (×${l.n})` : l.of > 1 ? ` (÷${l.of})` : ''} ${fmt(l.amount, { symbol: false })}`));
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

function CurrencyPanel({ cur, convertTo, onCurrency, onConvert, onSwap, rates, rate }) {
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
  const quickRef = useEdgeFade(cur);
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
        <button
          className="icon-btn swap-cur"
          onClick={onSwap}
          disabled={!convertTo || !rate}
          aria-label={convertTo ? `Reverse: make ${convertTo} the bill currency and convert the prices` : 'Reverse currencies'}
          title="Reverse"
        >
          <ArrowRightLeft size={18} />
        </button>
        <label className="select-field">
          <span>Also show in</span>
          <select value={convertTo} onChange={(e) => onConvert(e.target.value)}>
            <option value="">No conversion</option>
            {options(cur)}
          </select>
        </label>
      </div>
      <div className="quick fade-x" ref={quickRef} role="group" aria-label="Quick convert">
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
          <button className="icon-btn" onClick={rates.refresh} disabled={loading} aria-label="Refresh exchange rate">
            <RefreshCw size={18} className={loading ? 'spin' : ''} />
          </button>
        </div>
      )}
    </section>
  );
}

/** Marks a horizontal scroller with data-more-l / data-more-r so CSS fades only the side with more content. */
function useEdgeFade(dep) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.toggleAttribute('data-more-l', el.scrollLeft > 2);
      el.toggleAttribute('data-more-r', el.scrollLeft < max - 2);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [dep]);
  return ref;
}
