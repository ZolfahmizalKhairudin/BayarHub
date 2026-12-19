import { describe, it, expect } from 'vitest';
import { applyClaims, groupBalances, lastClaim, leaderboard, pairBreakdown, rankNews, settle, topThree } from './groups.js';

const people = [
  { id: 'me', name: 'Me' },
  { id: 'aina', name: 'Aina' },
  { id: 'hafiz', name: 'Hafiz' },
];
const equalBill = (id, amount, paidBy, extra = {}) => ({
  id, name: id, mode: 'equal', taxRate: '0', currency: 'MYR', equalAmount: String(amount),
  paidBy, people, items: [], createdAt: 1, ...extra,
});

describe('groupBalances', () => {
  it('nets several bills paid by different people into the fewest payments', () => {
    const group = {
      currency: 'MYR',
      bills: {
        a: equalBill('a', 90, 'me'), // each owes 30 to me
        b: equalBill('b', 30, 'aina'), // each owes 10 to aina
      },
      payments: [],
    };
    const { net, transfers } = groupBalances(group);
    // me: +60 -10 = +50; aina: -30 +20 = -10; hafiz: -30 -10 = -40
    expect(net).toEqual({ me: 5000, aina: -1000, hafiz: -4000 });
    expect(transfers).toEqual([
      { from: 'hafiz', to: 'me', amount: 4000 },
      { from: 'aina', to: 'me', amount: 1000 },
    ]);
  });

  it('takes payments off and skips bills nobody paid for yet', () => {
    const group = {
      currency: 'MYR',
      bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 60, '') },
      payments: [{ from: 'aina', to: 'me', amount: 3000 }],
    };
    const r = groupBalances(group);
    expect(r.transfers).toEqual([{ from: 'hafiz', to: 'me', amount: 3000 }]);
    expect(r.notCounted.map((n) => n.reason)).toEqual(['no-payer']);
  });

  it('converts bills in another currency at their saved rate', () => {
    const group = {
      currency: 'MYR',
      bills: { t: equalBill('t', 300, 'aina', { currency: 'THB', groupRate: 0.1228 }) },
      payments: [],
    };
    const { transfers } = groupBalances(group);
    // 100 THB each = RM 12.28
    expect(transfers).toEqual([
      { from: 'me', to: 'aina', amount: 1228 },
      { from: 'hafiz', to: 'aina', amount: 1228 },
    ]);
  });

  it('rounds to whole units for whole-unit group currencies', () => {
    expect(settle({ a: 1234500, b: -1234500 }, 100)).toEqual([{ from: 'b', to: 'a', amount: 1234500 }]);
  });
});

describe('pairBreakdown', () => {
  it('lists the bills and payments between two people and adds up to their transfer', () => {
    const group = {
      currency: 'MYR',
      bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 30, 'aina') },
      payments: [{ id: 'p', from: 'hafiz', to: 'me', amount: 500, at: '2026-01-01' }],
    };
    const bal = groupBalances(group);
    const aina = pairBreakdown(group, bal, 'me', 'aina');
    expect(aina.lines.map((l) => l.amount)).toEqual([3000, -1000]);
    expect(aina.total).toBe(1000); // aina pays me 10
    expect(aina.through).toBe(-1000); // the other 10 is evened out through hafiz
    const hafiz = pairBreakdown(group, bal, 'me', 'hafiz');
    expect(hafiz.lines.map((l) => l.amount)).toEqual([3000, -500]);
    expect(hafiz.total).toBe(3500);
    expect(hafiz.lines.reduce((s, l) => s + l.amount, 0) + hafiz.through).toBe(hafiz.total);
  });
});

describe('applyClaims', () => {
  const bill = {
    id: 'x', name: 'x', mode: 'items', taxRate: '0', currency: 'MYR', paidBy: 'me', createdAt: 1,
    people: [{ id: 'me', name: 'Me' }, { id: 'aina', name: 'Aina' }],
    items: [
      { id: 'i1', name: 'Rice', price: '10', qty: 1, sharedBy: ['me'] },
      { id: 'i2', name: 'Tea', price: '4', qty: 1, sharedBy: ['me', 'aina'] },
    ],
  };
  it('puts members on items they tapped and takes them off ones they untapped', () => {
    const out = applyClaims(
      { ...bill, claims: { i1: { aina: { on: true, at: 5 }, hafiz: { on: true, at: 6 } }, i2: { aina: { on: false, at: 7 } } } },
      { hafiz: { name: 'Hafiz' } },
    );
    expect(out.items[0].sharedBy).toEqual(['me', 'aina', 'hafiz']);
    expect(out.items[1].sharedBy).toEqual(['me']);
    expect(out.people.map((p) => p.name)).toEqual(['Me', 'Aina', 'Hafiz']);
  });
  it('skips taps the owner already took in', () => {
    const out = applyClaims({ ...bill, claimsSeen: 6, claims: { i2: { aina: { on: false, at: 6 } } } });
    expect(out.items[1].sharedBy).toEqual(['me', 'aina']);
    expect(lastClaim({ claims: { i2: { aina: { on: false, at: 6 } }, i1: { me: { on: true, at: 9 } } } })).toBe(9);
  });
  it('counts a tapped item in the balances', () => {
    const group = { currency: 'MYR', members: {}, payments: [], bills: { x: { ...bill, claims: { i1: { aina: { on: true, at: 1 } } } } } };
    // Rice 10 now split me/aina: aina owes 5 + tea 2
    expect(groupBalances(group).net).toEqual({ me: 700, aina: -700 });
  });
});

describe('leaderboard', () => {
  it('ranks by each person\'s own share, and tracks what they paid', () => {
    const group = { currency: 'MYR', members: {}, payments: [], bills: { a: equalBill('a', 90, 'me'), b: equalBill('b', 30, 'aina', { people: [{ id: 'aina', name: 'Aina' }, { id: 'hafiz', name: 'Hafiz' }] }) } };
    const rows = leaderboard(groupBalances(group)).filter((r) => r.spent > 0);
    expect(rows.map((r) => [r.id, r.spent, r.paid])).toEqual([
      ['aina', 4500, 3000],
      ['hafiz', 4500, 0],
      ['me', 3000, 9000],
    ]);
  });
});

describe('rank notifications', () => {
  const group = { currency: 'MYR', members: {}, payments: [], bills: { a: equalBill('a', 90, 'me') } };
  it('tells a member when they enter the top 3 or climb, not when nothing changed', () => {
    const top = topThree(group); // spent: everyone 30; paid: me 90; owes: aina, hafiz; owed: me
    expect(top.paid).toEqual([{ id: 'me', v: 9000 }]);
    const first = rankNews(top, 'me', {});
    expect(first.climbs.map((c) => [c.board, c.rank])).toEqual([['spent', 1], ['paid', 1], ['owed', 1]]);
    expect(rankNews(top, 'me', first.ranks).climbs).toEqual([]);
    // hafiz is #3 in spent: news the first time, quiet when that's what we last told him
    expect(rankNews(top, 'hafiz', {}).climbs.find((c) => c.board === 'spent')?.rank).toBe(3);
    expect(rankNews(top, 'hafiz', { spent: 3 }).climbs.find((c) => c.board === 'spent')).toBeUndefined();
    // climbing from #3 to #1 is news again
    expect(rankNews(top, 'me', { spent: 3 }).climbs.find((c) => c.board === 'spent')?.rank).toBe(1);
  });
  it('stays quiet until two people have spent something', () => {
    const solo = { currency: 'MYR', members: {}, payments: [], bills: { a: equalBill('a', 30, 'me', { people: [{ id: 'me', name: 'Me' }] }) } };
    expect(topThree(solo).spent).toEqual([]);
  });
});

import { computeSplit as _split } from './split.js';
describe('counts on multi-unit items', () => {
  const bill = (units) => ({
    id: 'b', mode: 'items', currency: 'MYR', taxRate: 0, serviceRate: 0, paidBy: 'a',
    people: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
    items: [{ id: 'i', name: 'Teh', price: '3', qty: 3, sharedBy: ['a', 'b'], ...(units ? { units } : {}) }],
  });
  const sub = (s, id) => s.people.find((p) => p.id === id).subtotal;
  it('splits evenly with no counts', () => {
    const s = _split(bill());
    expect(sub(s, 'a')).toBe(450);
    expect(sub(s, 'b')).toBe(450);
  });
  it('charges per unit when counts cover the quantity', () => {
    const s = _split(bill({ a: 2 }));
    expect(sub(s, 'a')).toBe(600);
    expect(sub(s, 'b')).toBe(300);
  });
  it('shares units nobody counted', () => {
    const b = bill({ a: 2 });
    b.items[0].qty = 5; // a had 2, b had 1, 2 left over split evenly
    const s = _split(b);
    expect(sub(s, 'a')).toBe(900);
    expect(sub(s, 'b')).toBe(600);
  });
  it('a claim with a count lands in units', () => {
    const b = { ...bill(), items: [{ ...bill().items[0], sharedBy: ['a'] }], claims: { i: { b: { on: true, at: 5, n: 2 } } } };
    const out = applyClaims(b, { b: { name: 'B' } });
    expect(out.items[0].sharedBy).toEqual(['a', 'b']);
    expect(out.items[0].units).toEqual({ b: 2 });
    const off = applyClaims({ ...out, claims: { i: { b: { on: false, at: 6 } } }, claimsSeen: 5 });
    expect(off.items[0].units).toBeUndefined();
  });
});

import { matchPeople } from './voice.js';
describe('voice name matching', () => {
  const people = [{ id: 'a', name: 'Ali' }, { id: 'b', name: 'Bala Kumar' }, { id: 'c', name: '' }];
  it('matches names loosely and spots everyone', () => {
    expect(matchPeople(['ali', 'Bala'], people)).toEqual({ ids: ['a', 'b'], everyone: false, unknown: [] });
    expect(matchPeople(['semua'], people).everyone).toBe(true);
    expect(matchPeople(['Chong'], people).unknown).toEqual(['Chong']);
  });
});
