import { describe, it, expect } from 'vitest';
import { toReceipt } from '../../api/scan.js';
import { effectiveTaxPct } from './receipt.js';

describe('toReceipt (Gemini answer → parseReceipt shape)', () => {
  it('maps fields, drops priceless lines and treats 0 as not printed', () => {
    const r = toReceipt({
      store_name: 'Kedai Kopi Ali',
      items: [
        { name: 'Nasi Lemak', qty: 2, unit_price: 6.5 },
        { name: 'Kurang Manis', qty: 1, unit_price: 0 },
        { name: 'Teh Tarik', qty: 0, unit_price: 2.8 },
      ],
      subtotal: 15.8, service_charge: 1.58, service_pct: 10, tax: 1.04, tax_pct: 6, discount: 0, total: 18.42,
    });
    expect(r.items).toEqual([
      { name: 'Nasi Lemak', qty: 2, price: 6.5 },
      { name: 'Teh Tarik', qty: 1, price: 2.8 },
    ]);
    expect(r.itemsTotal).toBe(15.8);
    expect(r.subtotal).toBe(15.8);
    expect(effectiveTaxPct(r)).toBe(16.58);
  });

  it('survives junk', () => {
    const r = toReceipt(null);
    expect(r.items).toEqual([]);
    expect(r.subtotal).toBeNull();
  });
});

describe('toReceipt discounts', () => {
  it('applies line vouchers to their item', () => {
    const r = toReceipt({
      store_name: 'Starbucks', subtotal: 28.58, tax: 1.71, tax_pct: 6, service_charge: 0, service_pct: 0, discount: 0, total: 30.3,
      items: [
        { name: 'Dolce Frappuccino', qty: 1, unit_price: 19, line_discount: 9.13 },
        { name: 'Mocha Frappuccino', qty: 1, unit_price: 17, line_discount: 8.16 },
        { name: 'Dark Mocha Frappuccino', qty: 1, unit_price: 19, line_discount: 9.13 },
      ],
    });
    expect(r.items.map((it) => it.price)).toEqual([9.87, 8.84, 9.87]);
    expect(r.itemsTotal).toBe(28.58);
    expect(effectiveTaxPct(r)).toBe(5.98);
  });

  it('spreads a bill-wide discount over the items by value', () => {
    const r = toReceipt({
      store_name: '', subtotal: 40, tax: 0, tax_pct: 0, service_charge: 0, service_pct: 0, discount: 10, total: 30,
      items: [
        { name: 'A', qty: 1, unit_price: 30, line_discount: 0 },
        { name: 'B', qty: 1, unit_price: 10, line_discount: 0 },
      ],
    });
    expect(r.items.map((it) => it.price)).toEqual([22.5, 7.5]);
  });

  it('does not take vouchers off twice when they are also reported as a bill discount', () => {
    const r = toReceipt({
      store_name: '', subtotal: 9.87, tax: 0, tax_pct: 0, service_charge: 0, service_pct: 0, discount: 9.13, total: 9.87,
      items: [{ name: 'A', qty: 1, unit_price: 19, line_discount: 9.13 }],
    });
    expect(r.items[0].price).toBe(9.87);
  });
});

describe('receipts in other languages', () => {
  it('keeps the printed name beside the English one', () => {
    const r = toReceipt({ items: [{ name: 'Pad Thai', original_name: 'ผัดไทย', qty: 1, unit_price: 80, line_discount: 0 }, { name: 'Coke', original_name: '', qty: 1, unit_price: 20, line_discount: 0 }], currency: 'thb' });
    expect(r.items[0]).toMatchObject({ name: 'Pad Thai', original: 'ผัดไทย', price: 80 });
    expect(r.items[1].original).toBeUndefined();
    expect(r.currency).toBe('THB');
  });
});
