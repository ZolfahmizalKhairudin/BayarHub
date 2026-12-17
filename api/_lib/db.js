// Server-only helpers for group endpoints. The secret key never leaves Vercel.
import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes } from 'node:crypto';
import { SUPABASE_URL, groupTopic } from '../../src/lib/supabaseConfig.js';

let client;
export function db() {
  if (!process.env.SUPABASE_SECRET_KEY) throw Object.assign(new Error('Groups are not set up'), { status: 503 });
  client ??= createClient(process.env.SUPABASE_URL || SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alikes (l/1, o/0, i)
export function newCode(len = 12) {
  const bytes = randomBytes(len);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}
export const newToken = () => randomBytes(24).toString('base64url');
export const hashToken = (t) => createHash('sha256').update(String(t)).digest('hex');

export const CODE_RE = /^[a-z0-9]{8,16}$/;
export const ID_RE = /^[a-z0-9_-]{1,40}$/i;

export function fail(res, status, error) {
  return res.status(status).json({ error });
}

/** Only requests from the app's own pages. */
export function sameOrigin(req) {
  const origin = req.headers.origin;
  return !origin || new URL(origin).host === req.headers.host;
}

export async function loadGroup(code) {
  const { data, error } = await db().from('groups').select('*').eq('code', code).maybeSingle();
  if (error) throw error;
  return data;
}

/** The leader, or the member who added this bill (they hold its key). */
export function canEditBill(group, bill, req) {
  const key = req.headers['x-bill-key'];
  // Someone the leader removed can no longer change the bills they added.
  if (bill?.by && !group.members[bill.by]) return false;
  return !!key && !!bill?.keyHash && hashToken(key) === bill.keyHash;
}

export function isAdmin(group, req) {
  const token = req.headers['x-group-token'];
  return !!token && !!group && hashToken(token) === group.admin_hash;
}

/** Tell everyone watching this group to refresh. Never fails the request. */
export async function ping(code) {
  try {
    const ch = db().channel(groupTopic(code));
    await ch.httpSend('changed', { at: Date.now() });
    await db().removeChannel(ch);
  } catch (err) {
    console.error('broadcast failed', err?.message ?? err);
  }
}

/** What a group looks like to the app (no secrets). */
export function publicGroup(g, payments) {
  return {
    code: g.code,
    name: g.name,
    currency: g.currency,
    closed: g.closed,
    anyoneAdds: !!g.anyone_adds,
    members: g.members,
    // keyHash lets the member who added a bill change it later; it stays on the server.
    bills: Object.fromEntries(Object.entries(g.bills ?? {}).map(([id, { keyHash, ...b }]) => [id, { ...b, byMember: !!keyHash }])),
    payments: (payments ?? []).map((p) => ({ id: p.id, from: p.from_id, to: p.to_id, amount: Number(p.amount), at: p.created_at })),
    updatedAt: g.updated_at,
  };
}

/** Keep only the bill fields the split needs; cap sizes. */
export function cleanBill(b) {
  if (!b || typeof b !== 'object' || !ID_RE.test(String(b.id))) return null;
  const str = (v, n) => String(v ?? '').slice(0, n);
  const people = (Array.isArray(b.people) ? b.people : []).slice(0, 40)
    .filter((p) => ID_RE.test(String(p?.id)))
    .map((p) => ({ id: String(p.id), name: str(p.name, 40) }));
  const ids = new Set(people.map((p) => p.id));
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 200).map((it) => ({
    id: str(it?.id, 40),
    name: str(it?.name, 60),
    price: str(it?.price, 16),
    qty: Math.min(99, Math.max(1, Math.round(+it?.qty || 1))),
    sharedBy: (Array.isArray(it?.sharedBy) ? it.sharedBy : []).map(String).filter((id) => ids.has(id)),
  }));
  return {
    id: String(b.id),
    name: str(b.name, 60),
    mode: b.mode === 'equal' ? 'equal' : 'items',
    taxRate: str(b.taxRate, 8),
    currency: str(b.currency, 3).toUpperCase(),
    equalAmount: str(b.equalAmount, 16),
    paidBy: ids.has(String(b.paidBy)) ? String(b.paidBy) : '',
    by: ID_RE.test(String(b.by ?? '')) ? String(b.by) : '',
    groupRate: Number.isFinite(+b.groupRate) && +b.groupRate > 0 ? +b.groupRate : null,
    // Newest friend tap the owner's phone has folded in; the server keeps any newer ones.
    claimsSeen: Number.isFinite(+b.claimsSeen) && +b.claimsSeen > 0 ? Math.round(+b.claimsSeen) : 0,
    people,
    items,
    createdAt: +b.createdAt || Date.now(),
    updatedAt: +b.updatedAt || Date.now(),
  };
}

export function handle(fn) {
  return async (req, res) => {
    if (!sameOrigin(req)) return fail(res, 403, 'Forbidden');
    try {
      return await fn(req, res);
    } catch (err) {
      console.error('group api', err?.status ?? '', err?.message ?? err);
      return fail(res, err?.status ?? 500, err?.status ? err.message : 'Something went wrong');
    }
  };
}
