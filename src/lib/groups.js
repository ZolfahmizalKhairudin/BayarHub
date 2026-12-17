// Groups: many bills between the same people, settled up together.
import { computeSplit } from './split.js';
import { stepOf } from './currencies.js';

// ---------- the groups this phone knows about ----------

const KEY = 'bayarhub:groups';

/** @returns {Array<{code:string, name:string, token?:string, me?:string, at:number}>} */
export function myGroups() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function rememberGroup(entry) {
  const list = myGroups();
  const i = list.findIndex((g) => g.code === entry.code);
  const next = i >= 0 ? { ...list[i], ...entry } : { at: Date.now(), ...entry };
  const out = i >= 0 ? list.map((g, j) => (j === i ? next : g)) : [next, ...list];
  try {
    localStorage.setItem(KEY, JSON.stringify(out));
  } catch {
    /* storage blocked: the group still works this session */
  }
  return next;
}

export function forgetGroup(code) {
  try {
    localStorage.removeItem(cacheKey(code));
    localStorage.setItem(KEY, JSON.stringify(myGroups().filter((g) => g.code !== code)));
  } catch {
    /* ignore */
  }
}

export const groupEntry = (code) => myGroups().find((g) => g.code === code);

// The last copy of each group, so its page shows at once while a fresh one loads.
const cacheKey = (code) => `bayarhub:group:${code}`;
export function cachedGroup(code) {
  try {
    return JSON.parse(localStorage.getItem(cacheKey(code))) ?? null;
  } catch {
    return null;
  }
}
export function cacheGroup(group) {
  try {
    localStorage.setItem(cacheKey(group.code), JSON.stringify(group));
  } catch {
    /* storage full: just no instant start next time */
  }
}

// ---------- talking to the server ----------

async function call(path, { method = 'GET', body, token, key } = {}) {
  const res = await fetch(`/api/groups${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { 'X-Group-Token': token } : {}),
      ...(key ? { 'X-Bill-Key': key } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

export const api = {
  create: (body) => call('', { method: 'POST', body }),
  get: (code) => call(`/${code}`),
  update: (code, token, body) => call(`/${code}`, { method: 'PATCH', token, body }),
  remove: (code, token) => call(`/${code}`, { method: 'DELETE', token }),
  // auth: { token } for the leader, { key } for the member who added the bill
  putBill: (code, auth, bill) => call(`/${code}/bills`, { method: 'PUT', ...auth, body: { bill } }),
  removeBill: (code, auth, id) => call(`/${code}/bills?id=${encodeURIComponent(id)}`, { method: 'DELETE', ...auth }),
  join: (code, id, name) => call(`/${code}/join`, { method: 'POST', body: { id, name } }),
  pay: (code, from, to, amount) => call(`/${code}/payments`, { method: 'POST', body: { from, to, amount } }),
  claim: (code, bill, item, member, on, n = 1) => call(`/${code}/claim`, { method: 'POST', body: { bill, item, member, on, n } }),
  unpay: (code, id) => call(`/${code}/payments?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

/** How this phone may change a group bill: with the bill's own key (a member added it),
 *  as the leader, or not at all. The server decides which one a bill accepts. */
export function billAuth(entry, billId) {
  const key = entry?.keys?.[billId];
  if (key) return { key };
  return entry?.token ? { token: entry.token } : null;
}

/** A random secret for a bill a member adds. */
export function newBillKey() {
  const b = new Uint8Array(18);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]);
}

export const groupUrl = (code) => `${location.origin}/g/${code}`;

// ---------- balances ----------

/**
 * A bill as everyone sees it: the owner's "who had it", with each member's own taps on top.
 * A member who tapped an item but isn't on the bill yet is added to it.
 * Returns the bill unchanged when nobody has tapped anything.
 */
export function applyClaims(bill, members = {}) {
  const claims = bill.claims;
  if (!claims || !Object.keys(claims).length) return bill;
  const seen = bill.claimsSeen ?? 0;
  const people = [...bill.people];
  const items = bill.items.map((it) => {
    const c = claims[it.id];
    if (!c) return it;
    let sharedBy = it.sharedBy;
    let units = it.units;
    const setUnits = (id, n) => {
      const next = { ...(units ?? {}) };
      if (n > 1) next[id] = n;
      else delete next[id];
      units = Object.keys(next).length ? next : undefined;
    };
    for (const [id, { on, at, n }] of Object.entries(c)) {
      if ((at ?? 0) <= seen) continue; // already folded into the owner's copy
      if (on) {
        if (!sharedBy.includes(id)) sharedBy = [...sharedBy, id];
        if (!people.some((p) => p.id === id)) people.push({ id, name: members[id]?.name ?? '' });
        setUnits(id, n ?? 1);
      } else {
        if (sharedBy.includes(id)) sharedBy = sharedBy.filter((x) => x !== id);
        setUnits(id, 0);
      }
    }
    if (sharedBy === it.sharedBy && units === it.units) return it;
    const out = { ...it, sharedBy };
    if (units) out.units = units;
    else delete out.units;
    return out;
  });
  return { ...bill, people, items };
}

/** The newest tap time on a bill (0 when none). */
export const lastClaim = (bill) =>
  Math.max(0, ...Object.values(bill.claims ?? {}).flatMap((c) => Object.values(c).map((x) => x.at ?? 0)));

/** Bill members in join order. */
export function memberList(group) {
  return Object.entries(group.members ?? {})
    .map(([id, m]) => ({ id, name: m.name || 'Someone', at: m.at }))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

/**
 * Who owes whom across every bill in the group, in the group currency's minor units.
 * Bills without "Paid by" don't count yet; bills in another currency need groupRate.
 */
export function groupBalances(group) {
  const step = stepOf(group.currency);
  const toGroup = (cents, rate) => Math.round((cents * rate) / step) * step;
  const net = {}; // + is owed money, - owes money
  const add = (id, v) => (net[id] = (net[id] ?? 0) + v);
  const bills = [];
  const notCounted = [];

  for (const raw of Object.values(group.bills ?? {}).sort((a, b) => a.createdAt - b.createdAt)) {
    const bill = applyClaims(raw, group.members);
    const split = computeSplit(bill);
    const rate = bill.currency === group.currency ? 1 : bill.groupRate;
    const payer = bill.people.find((p) => p.id === bill.paidBy);
    if (!(split.total > 0)) continue;
    if (!payer || !rate) {
      notCounted.push({ bill, reason: !payer ? 'no-payer' : 'no-rate', total: split.total });
      continue;
    }
    const shares = bill.people.map((p, i) => ({ id: p.id, amount: toGroup(split.people[i].total, rate) }));
    for (const s of shares) {
      if (s.id === payer.id || s.amount <= 0) continue;
      add(payer.id, s.amount);
      add(s.id, -s.amount);
    }
    bills.push({ bill, payer: payer.id, total: toGroup(split.total, rate), original: split.total, shares, rate });
  }

  for (const p of group.payments ?? []) {
    add(p.from, p.amount);
    add(p.to, -p.amount);
  }

  return { net, transfers: settle(net, step), bills, notCounted };
}

/**
 * Why `other` and `me` owe each other what they do, from me's side: + means other owes me.
 * Lists each bill and payment between the two of them. `through` is what the group's netting
 * moved via other people, so that the lines add up to the transfer shown.
 */
export function pairBreakdown(group, bal, me, other) {
  const lines = [];
  for (const b of bal.bills) {
    if (b.payer === me) {
      const s = b.shares.find((x) => x.id === other)?.amount ?? 0;
      if (s > 0) lines.push({ kind: 'bill', bill: b.bill, amount: s, at: b.bill.createdAt });
    } else if (b.payer === other) {
      const s = b.shares.find((x) => x.id === me)?.amount ?? 0;
      if (s > 0) lines.push({ kind: 'bill', bill: b.bill, amount: -s, at: b.bill.createdAt });
    }
  }
  for (const p of group.payments ?? []) {
    if (p.from === other && p.to === me) lines.push({ kind: 'paid', from: other, amount: -p.amount, at: Date.parse(p.at) });
    else if (p.from === me && p.to === other) lines.push({ kind: 'paid', from: me, amount: p.amount, at: Date.parse(p.at) });
  }
  lines.sort((a, b) => a.at - b.at);
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  const t = bal.transfers.find((x) => (x.from === other && x.to === me) || (x.from === me && x.to === other));
  const owed = t ? (t.to === me ? t.amount : -t.amount) : 0;
  return { lines, through: owed - sum, total: owed };
}

/**
 * Everyone's totals for the leaderboard: own share of every counted bill (spent), what they
 * paid at the till (paid), and where they stand now (net: + is owed money, - still owes).
 * Sorted by spent, biggest first.
 */
export function leaderboard(bal) {
  const by = {};
  const row = (id) => (by[id] ??= { id, spent: 0, paid: 0, bills: 0, net: 0 });
  for (const [id, v] of Object.entries(bal.net)) row(id).net = v;
  for (const b of bal.bills) {
    row(b.payer).paid += b.total;
    for (const s of b.shares) {
      if (s.amount <= 0) continue;
      row(s.id).spent += s.amount;
      row(s.id).bills += 1;
    }
  }
  return Object.values(by).sort((a, b) => b.spent - a.spent || b.paid - a.paid);
}

/** The leaderboard's categories. value: a person's number for it (only > 0 shows). */
export const LEADERBOARDS = [
  { key: 'spent', label: 'Spent', value: (r) => r.spent },
  { key: 'paid', label: 'Paid', value: (r) => r.paid },
  { key: 'owes', label: 'Owes', value: (r) => -r.net },
  { key: 'owed', label: 'Owed', value: (r) => r.net },
];

/**
 * Who is in the top 3 of each category: { spent: [{ id, v }, ...], ... }.
 * Empty until at least two people have spent something (the leaderboard isn't shown before that).
 */
export function topThree(group) {
  const rows = leaderboard(groupBalances(group));
  const out = {};
  const live = rows.filter((r) => r.spent > 0).length >= 2;
  for (const b of LEADERBOARDS) {
    out[b.key] = live
      ? rows
          .map((r) => ({ id: r.id, v: Math.round(b.value(r)) }))
          .filter((r) => r.v > 0)
          .sort((a, b2) => b2.v - a.v)
          .slice(0, 3)
      : [];
  }
  return out;
}

/**
 * Compare where a member is now with the ranks we last told them about.
 * Returns the new ranks to remember and the climbs worth a notification:
 * into the top 3, or higher than last time. Dropping out resets, so coming back counts again.
 */
export function rankNews(top, member, last = {}) {
  const ranks = {};
  const climbs = [];
  for (const b of LEADERBOARDS) {
    const i = top[b.key].findIndex((r) => r.id === member);
    const now = i >= 0 ? i + 1 : null;
    const before = last[b.key] ?? null;
    if (now != null) ranks[b.key] = now;
    if (now != null && (before == null || now < before)) climbs.push({ board: b.key, label: b.label, rank: now, value: top[b.key][i].v });
  }
  return { ranks, climbs };
}

/** The fewest payments that settle everyone: biggest debtor pays biggest creditor. */
export function settle(net, step = 1) {
  const debtors = [];
  const creditors = [];
  for (const [id, v] of Object.entries(net)) {
    if (v <= -step / 2) debtors.push({ id, left: -v });
    else if (v >= step / 2) creditors.push({ id, left: v });
  }
  const out = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.left - a.left);
    creditors.sort((a, b) => b.left - a.left);
    const d = debtors[0];
    const c = creditors[0];
    const amount = Math.min(d.left, c.left);
    out.push({ from: d.id, to: c.id, amount });
    d.left -= amount;
    c.left -= amount;
    if (d.left < step / 2) debtors.shift();
    if (c.left < step / 2) creditors.shift();
  }
  return out;
}
