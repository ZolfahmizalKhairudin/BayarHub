// POST /api/groups/:code/claim  { bill, item, member, on }  a member taps an item they had
import { db, fail, handle, loadGroup, ping, CODE_RE, ID_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'POST only');
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  if (group.closed) return fail(res, 400, 'This group is closed');
  const { bill: billId, item: itemId, member, on } = req.body ?? {};
  const bill = group.bills[String(billId)];
  if (!bill) return fail(res, 404, 'That bill is gone');
  if (!ID_RE.test(String(itemId)) || !bill.items?.some((it) => it.id === itemId)) return fail(res, 400, 'That item is gone');
  if (!group.members[member]) return fail(res, 400, 'Pick your name first');
  const { error } = await db().rpc('group_claim', {
    p_code: code,
    p_bill: bill.id,
    p_item: itemId,
    p_member: member,
    p_on: !!on,
    p_at: Date.now(),
  });
  if (error) throw error;
  await ping(code);
  return res.status(200).json({ ok: true });
});
