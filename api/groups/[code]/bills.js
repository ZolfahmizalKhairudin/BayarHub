// PUT    /api/groups/:code/bills  { bill }   add or update one bill
// DELETE /api/groups/:code/bills?id=billId  take a bill out
// A bill can be changed or removed only by whoever added it: the leader's bills with the
// leader's token, a member's bills with the key (X-Bill-Key) they sent when adding it.
// Members can add bills when the leader allows it.
import { db, fail, handle, loadGroup, isAdmin, canEditBill, hashToken, ping, notifyGroup, rankCheck, cleanBill, CODE_RE, ID_RE } from '../../_lib/db.js';
import { computeSplit, formatMoney } from '../../../src/lib/split.js';

export default handle(async (req, res) => {
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  const admin = isAdmin(group, req);
  // Member bills carry a key hash; the rest belong to the leader.
  const owns = (b) => (b.keyHash ? canEditBill(group, b, req) : admin);

  if (req.method === 'PUT') {
    const bill = cleanBill(req.body?.bill);
    if (!bill) return fail(res, 400, 'Bad bill');
    const old = group.bills[bill.id];
    const key = String(req.headers['x-bill-key'] ?? '');
    if (old && !owns(old)) return fail(res, 403, 'Only whoever added this bill can change it');
    if (!old && !admin && !(group.anyone_adds && !group.closed && key.length >= 16 && group.members[bill.by]))
      return fail(res, 403, 'Only the group leader can add bills');
    if (old ? old.keyHash : !admin) {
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
    if (!old) {
      // A new bill: tell everyone else's phone.
      const who = group.members[bill.by]?.name || 'Someone';
      const total = formatMoney(computeSplit(bill).total, bill.currency);
      await notifyGroup(code, {
        except: bill.by || undefined,
        title: `New bill in ${group.name}`,
        body: `${who} added ${bill.name.trim() ? `"${bill.name.trim()}", ` : 'a bill, '}${total}. Tap to see your share.`,
        url: `/g/${code}`,
        tag: `bill-${bill.id}`,
      });
    }
    await rankCheck(code);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id ?? '');
    if (!ID_RE.test(id)) return fail(res, 400, 'Bad bill id');
    const old = group.bills[id];
    if (old && !owns(old)) return fail(res, 403, 'Only whoever added this bill can remove it');
    const { error } = await db().rpc('group_remove_bill', { p_code: code, p_bill_id: id });
    if (error) throw error;
    await ping(code);
    await rankCheck(code);
    return res.status(200).json({ ok: true });
  }

  return fail(res, 405, 'Method not allowed');
});
