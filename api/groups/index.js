// POST /api/groups  { name, currency, members: [{id, name}], bill? }  -> { code, token, group }
import { db, newCode, newToken, hashToken, fail, handle, cleanBill, publicGroup, ID_RE } from '../_lib/db.js';
import { isCurrency } from '../../src/lib/currencies.js';

export default handle(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'POST only');
  const { name, currency, members, bill } = req.body ?? {};
  const title = String(name ?? '').trim().slice(0, 60);
  if (!title) return fail(res, 400, 'Give the group a name');
  const cur = String(currency ?? '').toUpperCase();
  if (!isCurrency(cur)) return fail(res, 400, 'Unknown currency');
  const now = new Date().toISOString();
  const memberMap = {};
  for (const m of (Array.isArray(members) ? members : []).slice(0, 40)) {
    if (ID_RE.test(String(m?.id))) memberMap[m.id] = { name: String(m.name ?? '').slice(0, 40), at: now };
  }
  const bills = {};
  const clean = bill ? cleanBill(bill) : null;
  if (clean) {
    bills[clean.id] = clean;
    for (const p of clean.people) memberMap[p.id] ??= { name: p.name, at: now };
  }

  const token = newToken();
  for (let tries = 0; tries < 3; tries++) {
    const code = newCode();
    const row = { code, name: title, currency: cur, admin_hash: hashToken(token), members: memberMap, bills };
    const { data, error } = await db().from('groups').insert(row).select().single();
    if (!error) return res.status(201).json({ code, token, group: publicGroup(data, []) });
    if (error.code !== '23505') throw error; // 23505 = code already taken: try another
  }
  return fail(res, 500, 'Could not create the group');
});
