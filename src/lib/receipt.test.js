import { describe, it, expect } from 'vitest';
import { parseReceipt, effectiveTaxPct, parseAmount } from './receipt.js';

const MAMAK = `
RESTORAN KAYU NASI KANDAR
No 12, Jalan SS2/24, Petaling Jaya
Tel: 03-7876 1234
SST Reg No: W10-1808-31012345
Invoice: 000812   Table: 7
Date: 17/12/2026 21:04
1 Nasi Kandar Ayam      14.90
3 x 2.00 Roti Canai      6.00
Ikan Bakar              38.00
4 Teh Tarik             11.20
Mee Goreng Mamak         9.50
Sub Total               79.60
Service Charge 10%       7.96
SST 6%                   5.25
Rounding                -0.01
TOTAL                   92.80
Cash                   100.00
Change                   7.20
Thank you, come again!
`;

describe('parseReceipt', () => {
  const r = parseReceipt(MAMAK);
  it('finds the store name', () => {
    expect(r.name).toBe('RESTORAN KAYU NASI KANDAR');
  });
  it('finds items with quantities and unit prices', () => {
    expect(r.items).toEqual([
      { name: 'Nasi Kandar Ayam', qty: 1, price: 14.9 },
      { name: 'Roti Canai', qty: 3, price: 2 },
      { name: 'Ikan Bakar', qty: 1, price: 38 },
      { name: 'Teh Tarik', qty: 4, price: 2.8 },
      { name: 'Mee Goreng Mamak', qty: 1, price: 9.5 },
    ]);
    expect(r.itemsTotal).toBe(79.6);
  });
  it('separates charges from items', () => {
    expect(r.subtotal).toBe(79.6);
    expect(r.service).toBe(7.96);
    expect(r.servicePct).toBe(10);
    expect(r.tax).toBe(5.25);
    expect(r.taxPct).toBe(6);
    expect(r.total).toBe(92.8);
  });
  it('derives one tax % that reproduces the printed charges', () => {
    expect(effectiveTaxPct(r)).toBe(16.6);
  });
});

describe('parseAmount', () => {
  it('handles thousands and comma decimals', () => {
    expect(parseAmount('1,234.50')).toBe(1234.5);
    expect(parseAmount('12,50')).toBe(12.5);
    expect(parseAmount('85.000,00')).toBe(85000);
  });
});

describe('effectiveTaxPct fallback', () => {
  it('compounds printed rates when amounts are missing', () => {
    expect(effectiveTaxPct({ subtotal: null, itemsTotal: 0, tax: 0, service: 0, taxPct: 6, servicePct: 10 })).toBe(16.6);
    expect(effectiveTaxPct({ subtotal: 50, itemsTotal: 50, tax: 0, service: 0, taxPct: null, servicePct: null })).toBe(null);
  });
});

describe('whole-unit currencies', () => {
  it('reads rupiah receipts with dot thousands', () => {
    const r = parseReceipt(`WARUNG BU SRI
2 Nasi Goreng 50.000
Es Teh Manis 8.000
Subtotal 58.000
PB1 10% 5.800
Total 63.800`, { decimals: 0 });
    expect(r.items).toEqual([
      { name: 'Nasi Goreng', qty: 2, price: 25000 },
      { name: 'Es Teh Manis', qty: 1, price: 8000 },
    ]);
    expect(r.tax).toBe(5800);
    expect(effectiveTaxPct(r)).toBe(10);
  });
});

describe('vouchers under an item', () => {
  const text = `BERJAYA STARBUCKS COFFEE
Invoice No: SB375R1-0183706
A DOLCE FRAPPUCCINO - V W 1 19.00
28ANNRM30.30 (V) -9.13
MOCHA FRAPPUCCINO - V W R 1 17.00
28ANNRM30.30 (V) -8.16
DARK MOCHA FRAPPUCCINO - V 1 19.00
28ANNRM30.30 (V) -9.13
Sub-Total RM 28.58
6% Service Tax (ST) RM 1.71
Rounding RM 0.01
Total Sales (Incl. ST) RM 30.30`;

  it('takes each voucher off the item above it', () => {
    const r = parseReceipt(text);
    expect(r.items.map((it) => [it.price, it.off])).toEqual([
      [9.87, 9.13],
      [8.84, 8.16],
      [9.87, 9.13],
    ]);
    expect(r.itemsTotal).toBe(28.58);
    expect(r.subtotal).toBe(28.58);
  });
});

describe('shopName', () => {
  it('drops legal suffixes and registration numbers', async () => {
    const { shopName } = await import('./receipt.js');
    expect(shopName('BERJAYA STARBUCKS COFFEE COMPANY SDN BHD (462026-H)')).toBe('BERJAYA STARBUCKS COFFEE');
    expect(shopName('Restoran Kayu Nasi Kandar')).toBe('Restoran Kayu Nasi Kandar');
    expect(shopName('PT Kopi Kenangan Tbk')).toBe('Kopi Kenangan');
    expect(shopName('Ya Kun Kaya Toast Pte. Ltd.')).toBe('Ya Kun Kaya Toast');
  });
});

describe('itemName', () => {
  it('drops trailing till codes only', async () => {
    const { itemName } = await import('./receipt.js');
    expect(itemName('Mocha Frappuccino - V W R')).toBe('Mocha Frappuccino');
    expect(itemName('Dark Mocha Frappuccino - V')).toBe('Dark Mocha Frappuccino');
    expect(itemName('Nasi Goreng - Kampung')).toBe('Nasi Goreng - Kampung');
    expect(itemName('Teh Tarik')).toBe('Teh Tarik');
  });
});

describe('detectCurrency', () => {
  it('reads unambiguous marks and ignores a bare $', async () => {
    const { detectCurrency } = await import('./receipt.js');
    expect(detectCurrency('Sub-Total RM 28.58\n6% Service Tax RM 1.71')).toBe('MYR');
    expect(detectCurrency('Latte 3.45\nTotal £8.05\nVAT 1.30')).toBe('GBP');
    expect(detectCurrency('Nasi Goreng Rp 25.000\nPPN 10%')).toBe('IDR');
    expect(detectCurrency('Burger $12.00\nTotal $12.00')).toBeNull();
  });
});

describe('pound receipts', () => {
  it('reads £ prices and sets 0% tax when the total is just the items', async () => {
    const r = parseReceipt('THE CORNER CAFE\nFlat White £3.45\nAlmond Croissant £2.95\nSub Total £6.40\nTOTAL £6.40');
    expect(r.items.map((it) => [it.name, it.price])).toEqual([
      ['Flat White', 3.45],
      ['Almond Croissant', 2.95],
    ]);
    expect(effectiveTaxPct(r)).toBe(0);
  });
});
