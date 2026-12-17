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
