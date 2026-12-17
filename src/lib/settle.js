// Who paid the bill, who still owes them, and who has paid them back.

/**
 * @returns {{ payer: number, owed: number, outstanding: number,
 *   people: Array<{ role: 'payer'|'owes'|'none', settled: boolean }> }}
 *   payer is an index (-1 when nobody is set); owed and outstanding are cents.
 */
export function settlement(bill, split) {
  const payer = bill.people.findIndex((p) => p.id === bill.paidBy);
  const settled = new Set(bill.settled ?? []);
  let owed = 0;
  let outstanding = 0;
  const people = bill.people.map((p, i) => {
    const total = split.people[i]?.total ?? 0;
    if (payer < 0 || !(split.total > 0)) return { role: 'none', settled: false };
    if (i === payer) return { role: 'payer', settled: false };
    if (total <= 0) return { role: 'none', settled: false };
    const done = settled.has(p.id);
    owed += total;
    if (!done) outstanding += total;
    return { role: 'owes', settled: done };
  });
  return { payer, owed, outstanding, people };
}

/** The line under each person: "Pay Aina", "Paid back", "Paid RM 30 · still owed RM 20". */
export function settleText(st, i, payerName, total, fmt) {
  const me = st.people[i];
  if (!me || me.role === 'none') return '';
  if (me.role === 'owes') return me.settled ? `Paid ${payerName} back` : `Pay ${payerName}`;
  if (st.owed <= 0) return `Paid ${fmt(total)}`;
  if (st.outstanding <= 0) return `Paid ${fmt(total)} · everyone paid back`;
  if (st.outstanding < st.owed) return `Paid ${fmt(total)} · still owed ${fmt(st.outstanding)}`;
  return `Paid ${fmt(total)} · gets back ${fmt(st.owed)}`;
}
