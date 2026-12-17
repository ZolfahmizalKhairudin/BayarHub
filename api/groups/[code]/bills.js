// PUT    /api/groups/:code/bills  { bill }   add or update one bill
// DELETE /api/groups/:code/bills?id=billId  take a bill out
// The leader can change any bill. When the group allows it, any member can add a bill,
// and change or remove it later with the key they sent (X-Bill-Key) when adding it.
import { db, fail, handle, loadGroup, isAdmin, canEditBill, hashToken, ping, cleanBill, CODE_RE, ID_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  const admin = isAdmin(group, req);

  if (req.method === 'PUT') {
    const bill = cleanBill(req.body?.bill);
    if (!bill) return fail(res, 400, 'Bad bill');
    const old = group.bills[bill.id];
    if (!admin) {
      const key = String(req.headers['x-bill-key'] ?? '');
      if (old ? !canEditBill(group, old, req) : !(group.anyone_adds && !group.closed && key.length >= 16))
        return fail(res, 403, old ? 'Only the leader or whoever added this bill can change it' : 'Only the group leader can add bills');
      // Members split between people already in the group, under the names the group knows.
      bill.people = bill.people.filter((p) => group.members[p.id]).map((p) => ({ id: p.id, name: group.members[p.id].name }));
      const ids = new Set(bill.people.map((p) => p.id));
      if (!ids.size) return fail(res, 400, 'Bad bill');
      for (const it of bill.items) it.sharedBy = it.sharedBy.filter((id) => ids.has(id));
      if (!ids.has(bill.paidBy)) bill.paidBy = '';
      if (!old) bill.keyHash = hashToken(key);
    }
    if (old?.keyHash) bill.keyHash = old.keyHash;
    if (old?.by) bill.by = old.by;
    else if (!group.members[bill.by]) bill.by = '';
    if (!old && Object.keys(group.bills).length >= 300) return fail(res, 400, 'This group has too many bills');
    const { error } = await db().rpc('group_put_bill', { p_code: code, p_bill: bill });
    if (error) throw error;
    await ping(code);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '');
    if (!ID_RE.test(id)) return fail(res, 400, 'Bad bill id');
    if (!admin && !canEditBill(group, group.bills[id], req)) return fail(res, 403, 'Only the leader or whoever added this bill can remove it');
    const { error } = await db().rpc('group_remove_bill', { p_code: code, p_bill_id: id });
    if (error) throw error;
    await ping(code);
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
