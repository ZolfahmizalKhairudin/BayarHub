import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronDown, Minus, Pencil, Plus, QrCode, Settings, Undo2, Users, X } from 'lucide-react';
import { computeSplit, formatMoney, toCents } from './lib/split.js';
import { disablePush, enablePush, pushOn, pushSupport } from './lib/push.js';
import { currency } from './lib/currencies.js';
import { api, LEADERBOARDS, leaderboard, pairBreakdown, cacheGroup, cachedGroup, groupBalances, groupEntry, groupUrl, memberList, rememberGroup } from './lib/groups.js';
import { uid } from './lib/store.js';
import { Amount, noteColor } from './App.jsx';
import { InviteSheet } from './InviteSheet.jsx';

const dateFmt = new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short' });

export function GroupView({ code, navigate, onAddBill, onEditBill, onLeave, onGroup, setToast }) {
  // Start from the last copy on this phone (instant), then refresh.
  const [group, setGroup] = useState(() => cachedGroup(code));
  const [error, setError] = useState('');
  const [entry, setEntry] = useState(() => groupEntry(code));
  const [inviteOpen, setInviteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState(null); // expanded bill id
  const [joinName, setJoinName] = useState('');
  const [picking, setPicking] = useState(false);
  const loaded = useRef(false);
  const seq = useRef(0); // newest request wins; an older reply never overwrites a newer state
  // Bills we've already shown, to point out new ones (from the copy on this phone, if any).
  const knownBills = useRef(group ? new Set(Object.keys(group.bills)) : null);
  const who = useRef({ me: null, leader: false });
  // Breakdown in your own payment box: hidden until you open it (remembered on this phone).
  const [showBd, setShowBd] = useState(() => localStorage.getItem('bayarhub:breakdown') === 'shown');
  const toggleBd = () =>
    setShowBd((v) => {
      try {
        localStorage.setItem('bayarhub:breakdown', v ? 'hidden' : 'shown');
      } catch {
        /* not remembered: fine */
      }
      return !v;
    }); // newest request wins; an older reply never overwrites a newer state

  const token = entry?.token;
  const leader = !!token;

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const { group } = await api.get(code);
      if (mine !== seq.current) return;
      loaded.current = true;
      setGroup(group);
      setError('');
      cacheGroup(group);
      onGroup?.(group);
      // A bill someone else added since we last looked: say so.
      if (knownBills.current) {
        const fresh = Object.values(group.bills).filter(
          (b) => !knownBills.current.has(b.id) && b.by !== who.current.me && !(who.current.leader && !b.byMember),
        );
        if (fresh.length) {
          const b = fresh[fresh.length - 1];
          const by = group.members[b.by]?.name;
          setToast(
            fresh.length > 1
              ? `${fresh.length} new bills in ${group.name}.`
              : `New bill${by ? ` from ${by}` : ''}: ${b.name.trim() || 'Untitled'}, ${formatMoney(computeSplit(b).total, b.currency)}.`,
            {
              label: 'View',
              run: () => {
                setOpen(b.id);
                setTimeout(() => document.getElementById(`gbill-${b.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
              },
            },
          );
        }
      }
      knownBills.current = new Set(Object.keys(group.bills));
      setEntry(rememberGroup({ code, name: group.name, currency: group.currency }));
    } catch (e) {
      if (mine !== seq.current) return;
      if (e.status === 404) {
        setGroup(null);
        setError('gone');
      } else if (!loaded.current) setError(e.message || 'Could not load the group');
    }
  }, [code]);

  // Live: a broadcast from the server after each change, plus a slow poll as a backstop.
  useEffect(() => {
    loaded.current = false;
    load();
    let unsub;
    let stopped = false;
    import('./lib/realtime.js')
      .then(({ subscribe }) => {
        if (!stopped) unsub = subscribe(code, load);
      })
      .catch(() => {});
    const visible = () => document.visibilityState === 'visible' && load();
    const t = setInterval(visible, 30000);
    document.addEventListener('visibilitychange', visible);
    return () => {
      stopped = true;
      unsub?.();
      clearInterval(t);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [code, load]);

  const bal = useMemo(() => (group ? groupBalances(group) : null), [group]);

  if (!group) {
    return (
      <div className="app">
        <header className="shell group-shell">
          <div className="shell-top">
            <button className="icon-btn on-shell back" onClick={() => navigate('/')} aria-label="My bills">
              <ArrowLeft size={20} />
            </button>
            <Logo />
            <span className="icon-btn" aria-hidden />
          </div>
          <h1 className="group-name">{entry?.name ?? (error ? 'Group' : <span className="sk sk-on-shell" style={{ width: 120 }} />)}</h1>
          {!error && (
            <div className="grand" aria-hidden>
              <span className="sk sk-on-shell" style={{ width: 90, height: 14 }} />
              <span className="sk sk-on-shell" style={{ width: 170, height: 44, marginTop: 6 }} />
              <span className="sk sk-on-shell" style={{ width: 150, height: 12, marginTop: 6 }} />
            </div>
          )}
        </header>
        <main className="content">
          {error ? (
            <div className="results-empty">
              <p>{error === 'gone' ? 'This group doesn’t exist any more, or the link is wrong.' : error}</p>
              <div className="btn-row one">
                {error !== 'gone' && (
                  <button className="btn secondary md" onClick={load}>
                    Try again
                  </button>
                )}
                {error === 'gone' && entry && (
                  <button
                    className="btn secondary md"
                    onClick={() => onLeave(code)}
                  >
                    Remove from this phone
                  </button>
                )}
              </div>
            </div>
          ) : (
            <GroupSkeleton />
          )}
        </main>
      </div>
    );
  }

  const cur = group.currency;
  const fmt = (c) => formatMoney(c, cur);
  const members = memberList(group);
  // One colour per person: members in join order, then anyone else on a bill (e.g. someone kicked).
  const colorIds = [...new Set([...members.map((m) => m.id), ...Object.values(group.bills).flatMap((b) => b.people.map((p) => p.id))])];
  const colorOf = (id) => noteColor(Math.max(0, colorIds.indexOf(id)));
  const billNames = {};
  for (const b of Object.values(group.bills)) for (const p of b.people) if (p.name.trim()) billNames[p.id] = p.name.trim();
  const nameOf = (id) => group.members[id]?.name?.trim() || billNames[id] || 'Someone';
  const me = entry?.me && group.members[entry.me] ? entry.me : null;
  const myNet = me ? bal.net[me] ?? 0 : 0;
  const step = 10 ** (2 - currency(cur).decimals);
  const settledUp = Math.abs(myNet) < step / 2;
  const spent = bal.bills.reduce((s, b) => s + b.total, 0);
  const transfers = [...bal.transfers].sort((a, b) => (b.from === me || b.to === me) - (a.from === me || a.to === me));
  const used = new Set([...bal.bills.flatMap((b) => b.shares.map((s) => s.id)), ...bal.notCounted.flatMap((n) => n.bill.people.map((p) => p.id)), ...group.payments.flatMap((p) => [p.from, p.to])]);
  const allBills = [...bal.bills.map((b) => ({ ...b, counted: true })), ...bal.notCounted.map((n) => ({ ...n, counted: false }))].sort(
    (a, b) => b.bill.createdAt - a.bill.createdAt,
  );

  // Change the group. `guess` shows the result straight away; the server's copy replaces it after.
  const run = async (key, fn, done, guess) => {
    setBusy(key);
    if (guess) {
      seq.current++; // drop replies to reads that started before this change
      setGroup((g) => (g ? guess(g) : g));
    }
    try {
      const out = await fn();
      if (done) done(out);
      load();
    } catch (e) {
      setToast(e.message || 'Something went wrong. Try again.');
      load(); // put back what the server really has
    } finally {
      setBusy('');
    }
  };
  const addPayment = (t) => (g) => ({ ...g, payments: [...g.payments, { id: `tmp-${uid()}`, from: t.from, to: t.to, amount: t.amount, at: new Date().toISOString() }] });
  // Tap an item you had (or untap it). Shown at once, saved beside the bill.
  const claim = (b, it, on, n = 1) =>
    run(
      `claim-${b.id}-${it.id}`,
      () => api.claim(code, b.id, it.id, me, on, n),
      null,
      (g) => {
        const raw = g.bills[b.id];
        if (!raw) return g;
        const claims = { ...(raw.claims ?? {}), [it.id]: { ...(raw.claims?.[it.id] ?? {}), [me]: { on, at: Date.now(), n } } };
        return { ...g, bills: { ...g.bills, [b.id]: { ...raw, claims } } };
      },
    );
  const dropPayment = (id) => (g) => ({ ...g, payments: g.payments.filter((p) => p.id !== id) });

  const pay = (t) =>
    run(
      `pay-${t.from}-${t.to}`,
      () => api.pay(code, t.from, t.to, t.amount),
      ({ id }) =>
        setToast(`${t.from === me ? 'You' : nameOf(t.from)} paid ${t.to === me ? 'you' : nameOf(t.to)} ${fmt(t.amount)}.`, {
          label: 'Undo',
          run: () => run(`unpay-${id}`, () => api.unpay(code, id), null, dropPayment(id)),
        }),
      addPayment(t),
    );

  const pickMe = (id) => {
    setEntry(rememberGroup({ code, me: id }));
    setPicking(false);
  };
  const join = (e) => {
    e.preventDefault();
    const name = joinName.trim();
    if (!name) return;
    const id = uid();
    pickMe(id);
    setJoinName('');
    run('join', () => api.join(code, id, name), null, (g) => ({ ...g, members: { ...g.members, [id]: { name, at: new Date().toISOString() } } }));
  };

  const showPicker = !me || picking;
  who.current = { me, leader };
  // The leader adds bills; when the group allows it, so can every member who has picked their name.
  const canAdd = !group.closed && (leader || (group.anyoneAdds && !!me));
  // Only whoever added a bill can change it: a member with its key, the leader for the rest.
  const canEdit = (b) => (b.byMember ? !!entry?.keys?.[b.id] : leader);
  const whoAdds = group.anyoneAdds ? 'anyone in the group' : 'the leader';

  return (
    <div className="app">
      <header className="shell group-shell">
        <div className="shell-top">
          <button className="icon-btn on-shell back" onClick={() => navigate('/')} aria-label="My bills">
            <ArrowLeft size={20} />
          </button>
          <Logo />
          <span className="shell-actions">
            <button className="icon-btn on-shell" onClick={() => setInviteOpen(true)} aria-label="Invite people">
              <QrCode size={20} />
            </button>
            <button className="icon-btn on-shell" onClick={() => setSettingsOpen(true)} aria-label={leader ? 'Group settings' : 'Group options'}>
              <Settings size={20} />
            </button>
          </span>
        </div>
        <h1 className="group-name">
          {group.name}
          {group.closed && <span className="group-closed">Closed</span>}
        </h1>
        <div className="grand">
          {me ? (
            <>
              <span className="grand-label">{settledUp ? 'You’re all square' : myNet < 0 ? 'You owe' : 'You’re owed'}</span>
              <Amount cents={Math.abs(myNet)} code={cur} className="grand-total" />
            </>
          ) : (
            <span className="grand-label">Pick your name below to see what you owe</span>
          )}
          <span className="grand-meta">
            {allBills.length} bill{allBills.length === 1 ? '' : 's'} · {fmt(spent)} spent
            {me && (
              <>
                {' · '}
                <button className="shell-link" onClick={() => setPicking((p) => !p)}>
                  You’re {nameOf(me)}
                </button>
              </>
            )}
          </span>
        </div>
      </header>

      <main className="content">
        {showPicker && (
          <section className="panel join" aria-labelledby="join-h">
            <div className="panel-head">
              <h2 id="join-h">Who are you?</h2>
              {me && (
                <button className="icon-btn" onClick={() => setPicking(false)} aria-label="Cancel">
                  <X size={18} />
                </button>
              )}
            </div>
            {members.length > 0 && (
              <div className="owners" role="group" aria-labelledby="join-h">
                {members.map((m) => (
                  <button key={m.id} className={m.id === me ? 'owner on' : 'owner'} style={{ '--c': colorOf(m.id) }} aria-pressed={m.id === me} onClick={() => pickMe(m.id)}>
                    <span className="dot swap-out" aria-hidden />
                    <span className="swap-ico" aria-hidden>
                      <Check size={14} />
                    </span>
                    {nameOf(m.id)}
                  </button>
                ))}
              </div>
            )}
            {!group.closed && (
              <form className="join-form" onSubmit={join}>
                <label className="join-label" htmlFor="join-name">
                  {members.length ? 'Not on the list? Add yourself' : 'Your name'}
                </label>
                <div className="join-row">
                  <input id="join-name" className="text-field" value={joinName} onChange={(e) => setJoinName(e.target.value)} placeholder="Your name" maxLength={40} autoComplete="given-name" />
                  <button className="btn primary md" disabled={!joinName.trim() || busy === 'join'}>
                    Join
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {bal.notCounted.length > 0 && (
          <div className="alert static">
            <AlertTriangle size={18} aria-hidden />
            <span>
              {bal.notCounted.length} bill{bal.notCounted.length > 1 ? 's don’t' : ' doesn’t'} count yet:{' '}
              {bal.notCounted.some((n) => n.reason === 'no-payer') ? 'nobody is set as the one who paid.' : 'its exchange rate is missing.'}
              {bal.notCounted.some((n) => canEdit(n.bill)) ? ' Edit it below to fix.' : ' Whoever added it needs to fix it.'}
            </span>
          </div>
        )}

        <section className="panel" aria-labelledby="settle-h">
          <div className="panel-head">
            <h2 id="settle-h">Settle up</h2>
            <span className="hint">fewest payments</span>
          </div>
          {transfers.length ? (
            <ul className="xfers">
              {transfers.map((t) => {
                const key = `pay-${t.from}-${t.to}`;
                const mine = t.from === me || t.to === me;
                return (
                  <li key={key} className={mine ? 'xfer mine' : 'xfer'}>
                    <span className="xfer-who">
                      <Who id={t.from} me={me} name={nameOf(t.from)} color={colorOf(t.from)} />
                      <ArrowRight size={16} className="xfer-arrow" aria-label="pays" />
                      <Who id={t.to} me={me} name={nameOf(t.to)} color={colorOf(t.to)} />
                    </span>
                    <span className="xfer-amt">{fmt(t.amount)}</span>
                    {mine && showBd && <Breakdown id={`bd-${key}`} group={group} bal={bal} me={me} t={t} nameOf={nameOf} fmt={fmt} />}
                    <div className="xfer-actions">
                      {(t.from === me || t.to === me || leader) && (
                        <button className="owner settle-tick" disabled={busy === key} onClick={() => pay(t)}>
                          <span className="swap-ico" aria-hidden>
                            <Check size={14} />
                          </span>
                          {t.from === me ? 'I’ve paid' : t.to === me ? 'Got it' : 'Mark paid'}
                        </button>
                      )}
                      {mine && (
                        <button
                          className="icon-btn bd-toggle"
                          onClick={toggleBd}
                          aria-expanded={showBd}
                          aria-controls={`bd-${key}`}
                          aria-label={showBd ? 'Hide breakdown' : 'Show breakdown'}
                          title={showBd ? 'Hide breakdown' : 'Show breakdown'}
                        >
                          <ChevronDown size={20} className={showBd ? 'chev up' : 'chev'} aria-hidden />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="results-empty">{bal.bills.length ? 'Everyone is settled up.' : canAdd ? 'No bills yet. Add one to start.' : `No bills yet. Bills are added by ${whoAdds}.`}</p>
          )}
        </section>

        <section className="panel" aria-labelledby="gbills-h">
          <div className="panel-head">
            <h2 id="gbills-h">
              Bills {allBills.length > 0 && <span className="count">{allBills.length}</span>}
            </h2>
            {cur && <span className="hint">in {cur}</span>}
          </div>
          {allBills.length === 0 && <p className="hint left">Bills added by {whoAdds} show up here, with each person&rsquo;s share.</p>}
          <ul className="gbills">
            {allBills.map((x) => {
              const b = x.bill;
              const isOpen = open === b.id;
              const myShare = x.counted && me ? x.shares.find((s) => s.id === me)?.amount ?? 0 : null;
              return (
                <li key={b.id} id={`gbill-${b.id}`} className={x.counted ? 'gbill' : 'gbill warn'}>
                  <button className="gbill-face" onClick={() => setOpen(isOpen ? null : b.id)} aria-expanded={isOpen}>
                    <span className="bill-title">{b.name.trim() || 'Untitled bill'}</span>
                    <span className="bill-sub">
                      {dateFmt.format(b.createdAt)} · {x.counted ? `${nameOf(x.payer)} paid` : x.reason === 'no-payer' ? 'Who paid? Not set' : 'No exchange rate'}
                      {myShare != null && myShare > 0 ? ` · your share ${fmt(myShare)}` : ''}
                    </span>
                    <span className="bill-total">
                      {x.counted ? fmt(x.total) : formatMoney(x.total, b.currency)}
                      <ChevronDown size={16} className={isOpen ? 'chev up' : 'chev'} aria-hidden />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="gbill-more">
                      {b.mode === 'items' && b.items.length > 0 && (
                        <>
                          <p className="gitems-h">{me && !group.closed ? 'Tap Mine on what you had' : 'Items'}</p>
                          <ul className="gitems">
                            {b.items.map((it) => {
                              const on = !!me && it.sharedBy.includes(me);
                              const qty = Math.max(1, Math.round(it.qty || 1));
                              const had = (id) => Math.max(1, it.units?.[id] ?? 1);
                              const mineN = on ? had(me) : 0;
                              const who = (id) => (id === me ? 'you' : nameOf(id)) + (qty > 1 && had(id) > 1 ? ` ×${had(id)}` : '');
                              return (
                                <li key={it.id}>
                                  <span className="gitem-name">
                                    {it.name.trim() || 'Item'}
                                    {(it.qty || 1) > 1 && <em> ×{it.qty}</em>}
                                    <small>{it.sharedBy.length ? it.sharedBy.map(who).join(', ') : 'Nobody yet'}</small>
                                  </span>
                                  <span className="gitem-price">
                                    {formatMoney(toCents(it.price), b.currency, { symbol: false })}
                                    {qty > 1 && <small> each</small>}
                                  </span>
                                  {me && !group.closed && on && qty > 1 ? (
                                    <span className="unit-step" style={{ '--c': colorOf(me) }} role="group" aria-label={`How many ${it.name.trim() || 'of this item'} you had`}>
                                      <button
                                        aria-label={mineN > 1 ? 'One fewer' : `Untap ${it.name.trim() || 'this item'}`}
                                        disabled={busy === `claim-${b.id}-${it.id}`}
                                        onClick={() => (mineN > 1 ? claim(b, it, true, mineN - 1) : claim(b, it, false))}
                                      >
                                        <Minus size={14} aria-hidden />
                                      </button>
                                      <output aria-live="polite">{mineN}</output>
                                      <button
                                        aria-label="One more"
                                        disabled={busy === `claim-${b.id}-${it.id}` || mineN >= qty}
                                        onClick={() => claim(b, it, true, mineN + 1)}
                                      >
                                        <Plus size={14} aria-hidden />
                                      </button>
                                    </span>
                                  ) : me && !group.closed && (
                                    <button
                                      className={on ? 'owner on' : 'owner'}
                                      style={{ '--c': colorOf(me) }}
                                      aria-pressed={on}
                                      aria-label={`${on ? 'Untap' : 'I had'} ${it.name.trim() || 'this item'}`}
                                      disabled={busy === `claim-${b.id}-${it.id}`}
                                      onClick={() => claim(b, it, !on)}
                                    >
                                      <span className="dot swap-out" aria-hidden />
                                      <span className="swap-ico" aria-hidden>
                                        <Check size={14} />
                                      </span>
                                      Mine
                                    </button>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                      {x.counted ? (
                        <ul className="note-lines">
                          {x.shares
                            .filter((s) => s.amount > 0)
                            .map((s) => (
                              <li key={s.id} className={s.id === me ? 'me' : ''}>
                                <span>
                                  <span className="dot" style={{ '--c': colorOf(s.id) }} aria-hidden /> {nameOf(s.id)}
                                  {s.id === x.payer && <em> paid</em>}
                                </span>
                                <span>{fmt(s.amount)}</span>
                              </li>
                            ))}
                          {b.currency !== cur && (
                            <li className="tax-line">
                              <span>
                                {formatMoney(x.original, b.currency)} at 1 {b.currency} = {x.rate.toPrecision(4)} {cur}
                              </span>
                              <span />
                            </li>
                          )}
                        </ul>
                      ) : (
                        <p className="hint left">{x.reason === 'no-payer' ? 'This bill counts once someone picks who paid it.' : 'The exchange rate for this bill is missing.'}</p>
                      )}
                      {canEdit(b) && (
                        <div className="gbill-actions">
                          <button className="btn secondary md" onClick={() => onEditBill(b, group)}>
                            <Pencil size={17} aria-hidden /> Edit bill
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <Leaderboard rows={leaderboard(bal)} me={me} nameOf={nameOf} colorOf={colorOf} fmt={fmt} />

        {group.payments.length > 0 && (
          <section className="panel" aria-labelledby="paid-h">
            <div className="panel-head">
              <h2 id="paid-h">Paid back</h2>
              <span className="count">{group.payments.length}</span>
            </div>
            <ul className="payments">
              {[...group.payments].reverse().map((p) => (
                <li key={p.id}>
                  <span className="pay-what">
                    <span>
                      <strong>{p.from === me ? 'You' : nameOf(p.from)}</strong> paid <strong>{p.to === me ? 'you' : nameOf(p.to)}</strong>
                    </span>
                    <span className="bill-sub">{dateFmt.format(new Date(p.at))}</span>
                  </span>
                  <span className="pay-amt">{fmt(p.amount)}</span>
                  {(leader || p.from === me || p.to === me) && (
                    <button
                      className="icon-btn"
                      disabled={busy === `unpay-${p.id}` || p.id.startsWith('tmp-')}
                      onClick={() => confirm(`Undo "${nameOf(p.from)} paid ${nameOf(p.to)} ${fmt(p.amount)}"?`) && run(`unpay-${p.id}`, () => api.unpay(code, p.id), null, dropPayment(p.id))}
                      aria-label="Undo this payment"
                    >
                      <Undo2 size={18} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="panel" aria-labelledby="gpeople-h">
          <div className="panel-head">
            <h2 id="gpeople-h">
              <Users size={18} aria-hidden /> People <span className="count">{members.length}</span>
            </h2>
          </div>
          <ul className="people">
            {members.map((m) => (
              <li key={m.id} className="chip static" style={{ '--c': colorOf(m.id) }}>
                <span className="dot" aria-hidden />
                <span className="chip-name">
                  {nameOf(m.id)}
                  {m.id === me && <em> (you)</em>}
                </span>
                {leader && m.id !== me && (
                  <button
                    className="chip-x"
                    disabled={busy === `rm-${m.id}`}
                    onClick={() =>
                      confirm(
                        used.has(m.id)
                          ? `Kick ${nameOf(m.id)} out of the group? They can't add or change bills any more. Bills they're on stay, so what they owe or are owed still counts.`
                          : `Kick ${nameOf(m.id)} out of the group?`,
                      ) && run(`rm-${m.id}`, () => api.update(code, token, { removeMember: m.id }), null, (g) => {
                        const { [m.id]: _gone, ...members } = g.members;
                        return { ...g, members };
                      })}
                    aria-label={`Kick ${nameOf(m.id)}`}
                  >
                    <X size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <GroupSettings
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          group={group}
          leader={leader}
          token={token}
          code={code}
          busy={busy}
          run={run}
          onLeave={onLeave}
          setToast={setToast}
          me={me}
        />
      </main>

      <footer className="bar">
        <button className={canAdd ? 'btn secondary' : 'btn primary grow'} onClick={() => setInviteOpen(true)}>
          <QrCode size={18} /> Invite
        </button>
        {canAdd && (
          <button className="btn primary grow" onClick={() => onAddBill(group)}>
            <Plus size={18} /> Add bill
          </button>
        )}
      </footer>

      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} url={groupUrl(code)} name={group.name} />
    </div>
  );
}

/** Group settings in a sheet, opened from the gear in the header. */
function GroupSettings({ open, onClose, group, leader, token, code, busy, run, onLeave, setToast, me }) {
  const ref = useRef(null);
  const [name, setName] = useState(group.name);
  useEffect(() => setName(group.name), [group.name]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="gset-h">
      <div className="sheet-inner">
        <div className="sheet-head">
          <h2 id="gset-h">{leader ? 'Group settings' : 'Group'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="gset">
        <NotifyRow code={code} pushKey={group.pushKey} me={me} setToast={setToast} />
        {leader && <p className="hint left">Only you, the leader, can change these.</p>}
      {leader && (
        <>
          <form
            className="join-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && name.trim() !== group.name) run('rename', () => api.update(code, token, { name: name.trim() }), null, (g) => ({ ...g, name: name.trim() }));
            }}
          >
            <input className="text-field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Group name" />
            <button className="btn secondary md" disabled={!name.trim() || name.trim() === group.name || busy === 'rename'}>
              Rename
            </button>
          </form>
          <label className="check-row gap-top">
            <input
              type="checkbox"
              checked={!!group.anyoneAdds}
              disabled={busy === 'anyone'}
              onChange={(e) => {
                const on = e.target.checked;
                run('anyone', () => api.update(code, token, { anyoneAdds: on }), null, (g) => ({ ...g, anyoneAdds: on }));
              }}
            />
            <span>
              <strong>Everyone can add bills</strong>
              <span className="check-sub">Members add what they paid. Each bill can only be changed by whoever added it.</span>
            </span>
          </label>
          <button
            className="btn secondary md full gap-top"
            disabled={busy === 'close'}
            onClick={() =>
              (group.closed || confirm('Close the group? Nobody new can join and you can’t add bills. You can reopen it later.')) &&
              run('close', () => api.update(code, token, { closed: !group.closed }), null, (g) => ({ ...g, closed: !g.closed }))
            }
          >
            {group.closed ? 'Reopen group' : 'Close group'}
          </button>
        </>
      )}
      {leader ? (
        <button
          className="btn ghost md danger full"
          disabled={busy === 'delete'}
          onClick={() => {
            if (!confirm(`Delete "${group.name}" for everyone? All its bills, balances and payments are gone for good, on every phone. This can't be undone.`)) return;
            run('delete', () => api.remove(code, token), () => {
              onLeave(code);
              setToast(`Deleted "${group.name}".`);
            });
          }}
        >
          {busy === 'delete' ? 'Deleting…' : 'Delete group'}
        </button>
      ) : (
        <button
          className="btn ghost md danger full"
          onClick={() => {
            if (!confirm('Leave this group? It goes from this phone, with any of its bills saved here. Your balance stays in the group, and you can come back with the link.')) return;
            onLeave(code);
          }}
        >
          Leave group
        </button>
      )}
        </div>
      </div>
    </dialog>
  );
}

/** Placeholder shapes in the page's real layout while the group loads the first time. */
function GroupSkeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Loading the group">
      <section className="panel">
        <div className="panel-head">
          <span className="sk" style={{ width: 84, height: 18 }} />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="sk-row">
            <span className="sk" style={{ width: i ? 120 : 150 }} />
            <span className="sk" style={{ width: 72, height: 20 }} />
          </div>
        ))}
      </section>
      <section className="panel">
        <div className="panel-head">
          <span className="sk" style={{ width: 52, height: 18 }} />
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="sk-row">
            <span className="sk-col">
              <span className="sk" style={{ width: [130, 100, 150][i] }} />
              <span className="sk" style={{ width: [170, 140, 120][i], height: 12 }} />
            </span>
            <span className="sk" style={{ width: 80, height: 20 }} />
          </div>
        ))}
      </section>
      <section className="panel">
        <div className="panel-head">
          <span className="sk" style={{ width: 70, height: 18 }} />
        </div>
        <div className="sk-chips">
          {[72, 60, 80].map((w, i) => (
            <span key={i} className="sk" style={{ width: w, height: 44, borderRadius: 12 }} />
          ))}
        </div>
      </section>
    </div>
  );
}

const BOARD_TEXT = {
  spent: { hint: 'own share of every bill', top: 'top spender', none: 'Nobody has spent anything yet.' },
  paid: { hint: 'paid at the till', top: 'paid the most', none: 'Nobody is set as paying a bill yet.' },
  owes: { hint: 'still has to pay', top: 'owes the most', none: 'Nobody owes anything. All settled!' },
  owed: { hint: 'still to get back', top: 'owed the most', none: 'Nobody is owed anything. All settled!' },
};
const BOARDS = LEADERBOARDS.map((b) => ({ ...b, ...BOARD_TEXT[b.key] }));

/** Leaderboard with a choice of category. Bars are relative to the top of the list. */
function Leaderboard({ rows: all, me, nameOf, colorOf, fmt }) {
  const [key, setKey] = useState(() => localStorage.getItem('bayarhub:board') || 'spent');
  const board = BOARDS.find((b) => b.key === key) ?? BOARDS[0];
  if (all.filter((r) => r.spent > 0).length < 2) return null;
  const pick = (k) => {
    setKey(k);
    try {
      localStorage.setItem('bayarhub:board', k);
    } catch {
      /* not remembered */
    }
  };
  const rows = all
    .map((r) => ({ ...r, v: Math.round(board.value(r)) }))
    .filter((r) => r.v > 0)
    .sort((a, b) => b.v - a.v);
  const top = rows[0]?.v ?? 1;
  return (
    <section className="panel" aria-labelledby="lb-h">
      <div className="panel-head">
        <h2 id="lb-h">Leaderboard</h2>
        <span className="hint">{board.hint}</span>
      </div>
      <div className="segmented lb-tabs" role="group" aria-label="Leaderboard category">
        {BOARDS.map((b) => (
          <button key={b.key} className={b.key === board.key ? 'seg on' : 'seg'} aria-pressed={b.key === board.key} onClick={() => pick(b.key)}>
            {b.label}
          </button>
        ))}
      </div>
      {!rows.length && <p className="hint left lb-none">{board.none}</p>}
      <ol className="lb">
        {rows.map((r, i) => (
          <li key={r.id} className={r.id === me ? 'me' : ''} style={{ '--c': colorOf(r.id) }}>
            <span className="lb-rank" aria-label={`Number ${i + 1}`}>
              {i + 1}
            </span>
            <span className="lb-who">
              <span className="lb-name">
                {r.id === me ? 'You' : nameOf(r.id)}
                {i === 0 && rows.length > 1 && <span className="lb-crown"> · {board.top}</span>}
              </span>
              <span className="lb-bar" aria-hidden>
                <span style={{ width: `${Math.max(4, (r.v / top) * 100)}%` }} />
              </span>
              <small>
                {r.bills} bill{r.bills === 1 ? '' : 's'}
                {r.paid > 0 ? ` · paid ${fmt(r.paid)} upfront` : ''}
              </small>
            </span>
            <span className="lb-amt">{fmt(r.v)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How the amount in your own payment box adds up: each bill and payment between you two. */
function Breakdown({ id, group, bal, me, t, nameOf, fmt }) {
  const other = t.from === me ? t.to : t.from;
  const { lines, through } = pairBreakdown(group, bal, me, other);
  // Read from the box's side: + adds to what is owed in the direction of the arrow.
  const sign = t.to === me ? 1 : -1;
  const who = nameOf(other);
  const money = (v) => `${v * sign < 0 ? '−' : '+'}${fmt(Math.abs(v))}`;
  if (!lines.length) return null;
  return (
    <ul className="xfer-lines" id={id} aria-label="How this adds up">
      {lines.map((l, i) => (
        <li key={i} className={l.amount * sign < 0 ? 'minus' : ''}>
          <span>
            {l.kind === 'bill' ? (
              <>
                <strong>{l.bill.name.trim() || 'Untitled bill'}</strong>
                <small>{l.amount > 0 ? `You paid · ${who}’s share` : `${who} paid · your share`}</small>
              </>
            ) : (
              <strong>{l.from === me ? `You paid ${who}` : `${who} paid you`}</strong>
            )}
          </span>
          <span className="xfer-line-amt">{money(l.amount)}</span>
        </li>
      ))}
      {Math.abs(through) > 0 && (
        <li className={through * sign < 0 ? 'minus' : ''}>
          <span>
            <strong>Evened out with others</strong>
            <small>so the group needs fewer payments</small>
          </span>
          <span className="xfer-line-amt">{money(through)}</span>
        </li>
      )}
    </ul>
  );
}

/** "Notify me about new bills": a phone notification even when BayarHub is closed. */
function NotifyRow({ code, pushKey, me, setToast }) {
  const [on, setOn] = useState(() => pushSupport() === 'ok' && pushOn(code));
  const [busy, setBusy] = useState(false);
  if (!pushKey) return null; // not set up on the server yet
  const support = pushSupport();
  const toggle = async (want) => {
    setBusy(true);
    try {
      if (want) await enablePush(code, pushKey, me);
      else await disablePush(code);
      setOn(want);
      if (want) setToast('You’ll get a notification when there’s a new bill.');
    } catch (e) {
      setToast(e.message || 'Couldn’t turn on notifications.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="notify-row">
      {support === 'ok' ? (
        <label className="check-row">
          <input type="checkbox" checked={on} disabled={busy} onChange={(e) => toggle(e.target.checked)} />
          <span>
            <strong>Notify me about new bills</strong>
            <span className="check-sub">A notification on this phone when someone adds a bill, even with BayarHub closed.</span>
          </span>
        </label>
      ) : (
        <p className="hint left">
          {support === 'ios-install'
            ? 'To get notified about new bills on iPhone: tap Share, then Add to Home Screen, and open BayarHub from there.'
            : 'This browser can’t show notifications.'}
        </p>
      )}
    </div>
  );
}

function Who({ id, me, name, color }) {
  return (
    <span className="who" style={{ '--c': color }}>
      <span className="dot" aria-hidden />
      {id === me ? 'You' : name}
    </span>
  );
}

function Logo() {
  return (
    <span className="logo" role="img" aria-label="BayarHub">
      <span aria-hidden>Bayar</span>
      <span className="hub" aria-hidden>
        hub
      </span>
    </span>
  );
}
