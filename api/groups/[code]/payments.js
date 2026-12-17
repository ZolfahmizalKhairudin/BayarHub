// POST   /api/groups/:code/payments  { from, to, amount }  someone paid someone back
// DELETE /api/groups/:code/payments?id=uuid                undo it
import { db, fail, handle, loadGroup, ping, rankCheck, CODE_RE } from '../../_lib/db.js';

const UUID_RE = /^[0-9a-f-]{36}$/i;

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');

  if (req.method === 'POST') {
    const from = String(req.body?.from ?? '');
    const to = String(req.body?.to ?? '');
    const amount = Math.round(Number(req.body?.amount));
    // People the leader removed can still pay back, or be paid back, what the bills say.
    const known = (id) => !!group.members[id] || Object.values(group.bills).some((b) => b.people?.some((p) => p.id === id));
    if (!known(from) || !known(to) || from === to) return fail(res, 400, 'Pick who paid whom');
    if (!(amount > 0 && amount < 1e13)) return fail(res, 400, 'Bad amount');
    const { data, error } = await db().from('payments').insert({ group_code: code, from_id: from, to_id: to, amount }).select('id').single();
    if (error) throw error;
    await ping(code);
    await rankCheck(code);
    return res.status(201).json({ id: data.id });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '');
    if (!UUID_RE.test(id)) return fail(res, 400, 'Bad payment id');
    const { error } = await db().from('payments').delete().eq('id', id).eq('group_code', code);
    if (error) throw error;
    await ping(code);
    await rankCheck(code);
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
