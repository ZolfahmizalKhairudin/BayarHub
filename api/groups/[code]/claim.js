// POST /api/groups/:code/claim  { bill, item, member, on, n }  a member taps an item they had (n of them)
import { db, fail, handle, loadGroup, ping, rankCheck, CODE_RE, ID_RE } from '../../_lib/db.js';

export default handle(async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'POST only');
  const code = String(req.query.code ?? '');
  if (!CODE_RE.test(code)) return fail(res, 404, 'Group not found');
  const group = await loadGroup(code);
  if (!group) return fail(res, 404, 'Group not found');
  if (group.closed) return fail(res, 400, 'This group is closed');
  const { bill: billId, item: itemId, member, on, n: rawN } = req.body ?? {};
  const bill = group.bills[String(billId)];
  if (!bill) return fail(res, 404, 'That bill is gone');
  if (!ID_RE.test(String(itemId)) || !bill.items?.some((it) => it.id === itemId)) return fail(res, 400, 'That item is gone');
  if (!group.members[member]) return fail(res, 400, 'Pick your name first');
  const qty = bill.items.find((it) => it.id === itemId).qty || 1;
  const n = Math.min(qty, Math.max(1, Math.round(+rawN || 1)));
  const args = { p_code: code, p_bill: bill.id, p_item: itemId, p_member: member, p_on: !!on, p_at: Date.now() };
  // A count of 1 is the plain tap, so it needs nothing newer than the original database function.
  const { error } = await db().rpc('group_claim', on && n > 1 ? { ...args, p_n: n } : args);
  if (error) throw error;
  await ping(code);
  await rankCheck(code);
  return res.status(200).json({ ok: true });
});
