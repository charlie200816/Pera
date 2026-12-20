const test = require('node:test');
const assert = require('node:assert');
const { parseReceipt } = require('../core.js');
const CATS = ['Food', 'Transport', 'School', 'Home', 'Shopping', 'Subscriptions'];

test('total line wins over cash tendered and change', () => {
  const r = parseReceipt('JOLLIBEE\nSUBTOTAL 900.00\nVAT 108.00\nTOTAL 1,008.00\nCASH 1,100.00\nCHANGE 92.00', CATS);
  assert.strictEqual(r.amt, 1008);
});

test('amount due beats a plain total, with P or peso sign read by OCR', () => {
  assert.strictEqual(parseReceipt('Total Sales P 950.00\nTotal Amount Due: ₱1,008.50\nCash 2000.00', CATS).amt, 1008.5);
  assert.strictEqual(parseReceipt('TOTAL P1008.00', CATS).amt, 1008);
});

test('total with the amount on the next line', () => {
  assert.strictEqual(parseReceipt('ITEM A 50.00\nTOTAL\n150.00\nCASH 200.00', CATS).amt, 150);
});

test('total qty and subtotal are not the total', () => {
  assert.strictEqual(parseReceipt('Total Qty: 3\nSubtotal 80.00\nTotal 89.60', CATS).amt, 89.6);
});

test('no total keyword: largest amount that is not cash or change', () => {
  assert.strictEqual(parseReceipt('Burger 89.00\nFries 45.00\nCash 500.00\nChange 366.00', CATS).amt, 89);
});

test('no amounts at all gives no amount', () => {
  assert.strictEqual(parseReceipt('THANK YOU\nCOME AGAIN', CATS).amt, undefined);
});

test('dates in common receipt formats', () => {
  assert.strictEqual(parseReceipt('Date: 12/18/2026 14:02', CATS).date, '2026-12-18');
  assert.strictEqual(parseReceipt('2026-12-18', CATS).date, '2026-12-18');
  assert.strictEqual(parseReceipt('Dec 18, 2026', CATS).date, '2026-12-18');
  assert.strictEqual(parseReceipt('18/12/2026', CATS).date, '2026-12-18');
  assert.strictEqual(parseReceipt('12-18-26', CATS).date, '2026-12-18');
  assert.strictEqual(parseReceipt('13/45/2026', CATS).date, undefined);
});

test('store is the first real name line, in title case', () => {
  assert.strictEqual(parseReceipt('JOLLIBEE FOODS CORP\nSM North EDSA\nVAT REG TIN 000-123\nTOTAL 99.00', CATS).store, 'Jollibee Foods Corp');
  assert.strictEqual(parseReceipt('OFFICIAL RECEIPT\n7-ELEVEN\nTOTAL 45.00', CATS).store, '7-Eleven');
});

test('category guessed only from categories the user has', () => {
  assert.strictEqual(parseReceipt('JOLLIBEE\nTOTAL 99.00', CATS).cat, 'Food');
  assert.strictEqual(parseReceipt('PETRON\nTOTAL 500.00', CATS).cat, 'Transport');
  assert.strictEqual(parseReceipt('JOLLIBEE\nTOTAL 99.00', ['Transport']).cat, undefined);
  assert.strictEqual(parseReceipt('JOLLIBEE\nTOTAL 99.00', ['Food and drinks']).cat, 'Food and drinks');
});

test('garbage input does not throw', () => {
  assert.deepStrictEqual(parseReceipt('', CATS), {});
  assert.deepStrictEqual(parseReceipt(null, CATS), {});
});
