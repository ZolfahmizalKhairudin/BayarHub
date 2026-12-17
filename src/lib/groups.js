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
  // auth: { token } for the leader, { key } for the member who added the bill
  putBill: (code, auth, bill) => call(`/${code}/bills`, { method: 'PUT', ...auth, body: { bill } }),
  removeBill: (code, auth, id) => call(`/${code}/bills?id=${encodeURIComponent(id)}`, { method: 'DELETE', ...auth }),
  join: (code, id, name) => call(`/${code}/join`, { method: 'POST', body: { id, name } }),
  pay: (code, from, to, amount) => call(`/${code}/payments`, { method: 'POST', body: { from, to, amount } }),
  unpay: (code, id) => call(`/${code}/payments?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

/** How this phone may change a group bill: as leader, with the bill's own key, or not at all. */
export function billAuth(entry, billId) {
  if (entry?.token) return { token: entry.token };
  const key = entry?.keys?.[billId];
  return key ? { key } : null;
}

/** A random secret for a bill a member adds. */
export function newBillKey() {
  const b = new Uint8Array(18);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]);
}

export const groupUrl = (code) => `${location.origin}/g/${code}`;

// ---------- balances ----------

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

  for (const bill of Object.values(group.bills ?? {}).sort((a, b) => a.createdAt - b.createdAt)) {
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
