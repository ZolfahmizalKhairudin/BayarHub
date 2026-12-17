// POST   /api/groups/:code/push  { subscription, member }  this phone wants new-bill notifications
// DELETE /api/groups/:code/push  { endpoint }               it doesn't any more
import { db, fail, handle, loadGroup, currentRanks, CODE_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');

  if (req.method === 'POST') {
    const group = await loadGroup(code);
    if (!group) return fail(res, 404, 'Group not found');
    const sub = req.body?.subscription;
    const endpoint = String(sub?.endpoint ?? '');
    if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !sub?.keys?.p256dh || !sub?.keys?.auth)
      return fail(res, 400, 'Bad subscription');
    const member = group.members[req.body?.member] ? String(req.body.member) : null;
    const { error } = await db()
      .from('push_subs')
      .upsert({
        group_code: code,
        endpoint,
        member_id: member,
        sub: { endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } },
        ranks: await currentRanks(code, member).catch(() => ({})),
      });
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const endpoint = String(req.body?.endpoint ?? '');
    const { error } = await db().from('push_subs').delete().eq('group_code', code).eq('endpoint', endpoint);
    if (error) throw error;
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
