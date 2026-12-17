// PUT    /api/groups/:code/bills  (leader) { bill }   add or update one bill
// DELETE /api/groups/:code/bills?id=billId  (leader)  take a bill out
import { db, fail, handle, loadGroup, isAdmin, ping, cleanBill, CODE_RE, ID_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  if (!isAdmin(group, req)) return fail(res, 403, 'Only the group leader can change bills');

  if (req.method === 'PUT') {
    const bill = cleanBill(req.body?.bill);
    if (!bill) return fail(res, 400, 'Bad bill');
    if (!group.bills[bill.id] && Object.keys(group.bills).length >= 300) return fail(res, 400, 'This group has too many bills');
    const { error } = await db().rpc('group_put_bill', { p_code: code, p_bill: bill });
    if (error) throw error;
    await ping(code);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '');
    if (!ID_RE.test(id)) return fail(res, 400, 'Bad bill id');
    const { error } = await db().rpc('group_remove_bill', { p_code: code, p_bill_id: id });
    if (error) throw error;
    await ping(code);
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
