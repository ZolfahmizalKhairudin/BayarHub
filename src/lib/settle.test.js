import { describe, it, expect } from 'vitest';
import { settlement, settleText } from './settle.js';

const fmt = (c) => `RM ${(c / 100).toFixed(2)}`;
const bill = (paidBy, settled) => ({
  paidBy,
  settled,
  people: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
});
const split = { total: 9000, people: [{ total: 3000 }, { total: 3000 }, { total: 3000 }] };

describe('settlement', () => {
  it('is empty without a payer', () => {
    const st = settlement(bill(''), split);
    expect(st.payer).toBe(-1);
    expect(settleText(st, 1, 'A', split.total, fmt)).toBe('');
  });

  it('tracks who has paid back', () => {
    const st = settlement(bill('a', ['b']), split);
    expect(st.owed).toBe(6000);
    expect(st.outstanding).toBe(3000);
    expect(settleText(st, 0, 'A', split.total, fmt)).toBe('Paid RM 90.00 · still owed RM 30.00');
    expect(settleText(st, 1, 'A', split.total, fmt)).toBe('Paid A back');
    expect(settleText(st, 2, 'A', split.total, fmt)).toBe('Pay A');
  });

  it('says when everyone has paid back, and ignores ticks for the payer', () => {
    const st = settlement(bill('a', ['a', 'b', 'c']), split);
    expect(st.outstanding).toBe(0);
    expect(settleText(st, 0, 'A', split.total, fmt)).toBe('Paid RM 90.00 · everyone paid back');
  });

  it('gets back the full amount when nobody has paid yet', () => {
    const st = settlement(bill('a', undefined), split);
    expect(settleText(st, 0, 'A', split.total, fmt)).toBe('Paid RM 90.00 · gets back RM 60.00');
  });
});
