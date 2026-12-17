import { useEffect, useState } from 'react';

const KEY = 'bayarhub:v1';

export const uid = () => Math.random().toString(36).slice(2, 10);

export function newBill(people) {
  const now = Date.now();
  return {
    id: uid(),
    name: '',
    mode: 'items',
    taxRate: '6',
    currency: 'MYR',
    convertTo: '',
    equalAmount: '',
    paidBy: '',
    people: people ?? [
      { id: uid(), name: 'Me' },
      { id: uid(), name: '' },
    ],
    items: [],
    createdAt: now,
    updatedAt: now,
  };
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && Array.isArray(data.bills) && data.bills.length) return data;
  } catch {
    /* corrupted storage: start fresh */
  }
  const bill = newBill();
  return { bills: [bill], currentId: bill.id };
}

export function useBills() {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state]);

  const current = state.bills.find((b) => b.id === state.currentId) ?? state.bills[0];

  const updateBill = (fn) =>
    setState((s) => ({
      ...s,
      bills: s.bills.map((b) => (b.id === current.id ? { ...fn(b), updatedAt: Date.now() } : b)),
    }));

  const createBill = () =>
    setState((s) => {
      // Same group again is the common case: carry the people over.
      const prev = s.bills.find((b) => b.id === s.currentId);
      const bill = newBill(prev?.people.filter((p) => p.name.trim()).map((p) => ({ ...p })));
      // Keep the trip's currencies too.
      if (prev) Object.assign(bill, { currency: prev.currency ?? 'MYR', convertTo: prev.convertTo ?? '' });
      if (!bill.people.length) bill.people = newBill().people;
      return { bills: [bill, ...s.bills], currentId: bill.id };
    });

  const openBill = (id) => setState((s) => ({ ...s, currentId: id }));

  /** Put a bill on this phone (replacing one with the same id) and open it. */
  const putBill = (bill) =>
    setState((s) => {
      const rest = s.bills.filter((b) => b.id !== bill.id);
      return { bills: [{ ...bill }, ...rest], currentId: bill.id };
    });

  /** Delete every saved bill that matches, e.g. all bills of a group. */
  const deleteWhere = (match) =>
    setState((s) => {
      const bills = s.bills.filter((b) => !match(b));
      if (!bills.length) {
        const bill = newBill();
        return { bills: [bill], currentId: bill.id };
      }
      return { bills, currentId: bills.some((b) => b.id === s.currentId) ? s.currentId : bills[0].id };
    });

  /** Change any saved bill, not only the open one. */
  const patchBill = (id, patch) =>
    setState((s) => ({ ...s, bills: s.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));

  const deleteBill = (id) =>
    setState((s) => {
      const bills = s.bills.filter((b) => b.id !== id);
      if (!bills.length) {
        const bill = newBill();
        return { bills: [bill], currentId: bill.id };
      }
      return { bills, currentId: s.currentId === id ? bills[0].id : s.currentId };
    });

  return { bills: state.bills, current, updateBill, createBill, openBill, deleteBill, putBill, patchBill, deleteWhere };
}
