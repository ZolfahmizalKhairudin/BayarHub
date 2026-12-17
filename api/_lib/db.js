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
    // Public half of the push key, so phones can sign up for notifications (null: not set up).
    pushKey: process.env.VAPID_PUBLIC_KEY || null,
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
    ...unitsField(it?.units, ids),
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

/**
 * Send a phone notification to everyone in the group who asked for one, except `except`.
 * Quietly does nothing when push isn't set up. Drops phones that have gone away.
 */
export async function notifyGroup(code, { except, title, body, url, tag }) {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return;
  try {
    const { default: webpush } = await import('web-push');
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://bayarhub.vercel.app', pub, priv);
    const { data: subs, error } = await db().from('push_subs').select('endpoint, member_id, sub').eq('group_code', code);
    if (error) throw error;
    const payload = JSON.stringify({ title, body, url, tag });
    const gone = [];
    await Promise.allSettled(
      (subs ?? [])
        .filter((s) => !except || s.member_id !== except)
        .map((s) =>
          webpush.sendNotification(s.sub, payload, { TTL: 60 * 60 * 24, urgency: 'normal' }).catch((err) => {
            if (err?.statusCode === 404 || err?.statusCode === 410) gone.push(s.endpoint);
          }),
        ),
    );
    if (gone.length) await db().from('push_subs').delete().eq('group_code', code).in('endpoint', gone);
  } catch (err) {
    console.error('push failed', err?.message ?? err);
  }
}

const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };

/**
 * After anything that can move the leaderboard: tell each member's phone when they've climbed
 * into the top 3 of a category, or higher within it. Never fails the request.
 */
export async function rankCheck(code) {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return;
  try {
    const { data: subs, error } = await db().from('push_subs').select('endpoint, member_id, sub, ranks').eq('group_code', code);
    if (error) throw error;
    const watching = (subs ?? []).filter((s) => s.member_id);
    if (!watching.length) return;
    const [g, { data: payments, error: e2 }] = await Promise.all([
      loadGroup(code),
      db().from('payments').select('*').eq('group_code', code),
    ]);
    if (e2) throw e2;
    if (!g) return;
    const { topThree, rankNews } = await import('../../src/lib/groups.js');
    const { formatMoney } = await import('../../src/lib/split.js');
    const top = topThree(publicGroup(g, payments));
    const { default: webpush } = await import('web-push');
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://bayarhub.vercel.app', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    await Promise.allSettled(
      watching.map(async (s) => {
        const { ranks, climbs } = rankNews(top, s.member_id, s.ranks ?? {});
        if (JSON.stringify(ranks) !== JSON.stringify(s.ranks ?? {}))
          await db().from('push_subs').update({ ranks }).eq('group_code', code).eq('endpoint', s.endpoint);
        if (!climbs.length) return;
        const best = Math.min(...climbs.map((c) => c.rank));
        const body = `You're now ${climbs.map((c) => `#${c.rank} in ${c.label} (${formatMoney(c.value, g.currency)})`).join(', ')}.`;
        await webpush
          .sendNotification(s.sub, JSON.stringify({ title: `${MEDAL[best]} ${g.name} leaderboard`, body, url: `/g/${code}`, tag: `rank-${code}` }), { TTL: 60 * 60 * 24 })
          .catch(async (err) => {
            if (err?.statusCode === 404 || err?.statusCode === 410)
              await db().from('push_subs').delete().eq('group_code', code).eq('endpoint', s.endpoint);
          });
      }),
    );
  } catch (err) {
    console.error('rank check failed', err?.message ?? err);
  }
}

/** The places a member holds right now, so signing up doesn't announce them as news. */
export async function currentRanks(code, member) {
  if (!member) return {};
  const [g, { data: payments }] = await Promise.all([loadGroup(code), db().from('payments').select('*').eq('group_code', code)]);
  if (!g) return {};
  const { topThree, rankNews } = await import('../../src/lib/groups.js');
  return rankNews(topThree(publicGroup(g, payments)), member, {}).ranks;
}

/** Keep an item's per-person counts ({id: n}, 2..99), dropping anyone not on the bill. */
function unitsField(units, ids) {
  if (!units || typeof units !== 'object') return {};
  const out = {};
  for (const [id, n] of Object.entries(units)) {
    const v = Math.min(99, Math.round(+n || 0));
    if (ids.has(id) && v > 1) out[id] = v;
  }
  return Object.keys(out).length ? { units: out } : {};
}
