// GET   /api/groups/:code                          -> { group }
// PATCH /api/groups/:code  (leader) { name?, currency?, closed?, removeMember?, anyoneAdds? }
// DELETE /api/groups/:code (leader)  delete the group for everyone
import { db, fail, handle, loadGroup, isAdmin, ping, publicGroup, CODE_RE, ID_RE } from '../../_lib/db.js';
import { isCurrency } from '../../../src/lib/currencies.js';

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  if (req.method === 'GET') {
    // Both reads at once: one round trip to the database instead of two.
    const [group, { data: payments, error }] = await Promise.all([
      loadGroup(code),
      db().from('payments').select('*').eq('group_code', code).order('created_at'),
    ]);
    if (!group) return fail(res, 404, 'Group not found');
    if (error) throw error;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ group: publicGroup(group, payments) });
  }

  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');

  if (req.method === 'PATCH') {
    if (!isAdmin(group, req)) return fail(res, 403, 'Only the group leader can do that');
    const { name, currency, closed, removeMember, anyoneAdds } = req.body ?? {};
    const patch = { updated_at: new Date().toISOString() };
    if (name != null) {
      const t = String(name).trim().slice(0, 60);
      if (!t) return fail(res, 400, 'Give the group a name');
      patch.name = t;
    }
    if (currency != null) {
      const c = String(currency).toUpperCase();
      if (!isCurrency(c)) return fail(res, 400, 'Unknown currency');
      patch.currency = c;
    }
    if (closed != null) patch.closed = !!closed;
    if (anyoneAdds != null) patch.anyone_adds = !!anyoneAdds;
    if (removeMember != null && ID_RE.test(String(removeMember))) {
      const { [removeMember]: _gone, ...rest } = group.members;
      patch.members = rest;
    }
    const { error } = await db().from('groups').update(patch).eq('code', code);
    if (error) throw error;
    await ping(code);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    if (!isAdmin(group, req)) return fail(res, 403, 'Only the group leader can delete the group');
    const { error } = await db().from('groups').delete().eq('code', code); // payments go with it
    if (error) throw error;
    await ping(code); // open pages reload and find it gone
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
