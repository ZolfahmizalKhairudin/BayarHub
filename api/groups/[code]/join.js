// POST /api/groups/:code/join  { id, name }  a friend adds themselves
import { db, fail, handle, loadGroup, ping, CODE_RE, ID_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'POST only');
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  if (group.closed) return fail(res, 400, 'This group is closed');
  const id = String(req.body?.id ?? '');
  const name = String(req.body?.name ?? '').trim().slice(0, 40);
  if (!ID_RE.test(id) || !name) return fail(res, 400, 'Enter your name');
  if (!group.members[id] && Object.keys(group.members).length >= 40) return fail(res, 400, 'This group is full');
  const { error } = await db().rpc('group_join', { p_code: code, p_id: id, p_name: name });
  if (error) throw error;
  await ping(code);
  return res.status(200).json({ ok: true });
});
