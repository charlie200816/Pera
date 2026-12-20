const test = require('node:test');
const assert = require('node:assert');
const C = require('../core.js');

const tx = (o) => Object.assign({ id: 'a' + Math.random().toString(36).slice(2, 8), type: 'out', amt: 100, note: 'x', ts: '2026-12-01T10:00', cat: 'Home' }, o);

test('empty state gets a Cash account and no entries', () => {
  const S = C.sanitize({});
  assert.strictEqual(S.accts.length, 1);
  assert.strictEqual(S.accts[0].kind, 'cash');
  assert.deepStrictEqual(S.tx, []);
});

test('old data: entries without account go to Cash, settled debt has 0 left', () => {
  const S = C.sanitize({
    tx: [tx({ id: 'old1' })],
    debts: [{ id: 'd1', kind: 'owe', who: 'Ana', amt: 500, done: true, paidAt: '2026-11-02T09:00' }],
  });
  assert.strictEqual(S.tx[0].acct, S.accts[0].id);
  assert.strictEqual(C.debtLeft(S.debts[0]), 0);
  assert.strictEqual(S.debts[0].pays[0].ts, '2026-11-02T09:00');
});

test('malicious backup: ids regenerated, bad types dropped, strings stay text', () => {
  const S = C.sanitize({
    tx: [tx({ id: '"><img src=x onerror=alert(1)>' }), tx({ type: '<b>' }), tx({ amt: -5 }), tx({ ts: '<script>' })],
    subs: [{ id: 'x"', name: 'Net', amt: 10, due: '2026-12-01"><b>', every: 'month', lead: 3, cat: 'Home' }],
    cur: '<x>', theme: 'evil', pal: '"><b>',
  });
  assert.strictEqual(S.tx.length, 1);
  assert.ok(/^[a-z0-9]{1,24}$/.test(S.tx[0].id));
  assert.strictEqual(S.subs.length, 0);
  assert.strictEqual(S.cur, 'USD');
  assert.strictEqual(S.theme, 'auto');
  assert.strictEqual(S.pal, 'default');
});

test('card purchase then paying the card is spent once', () => {
  const S = C.sanitize({
    accts: [{ id: 'bank', name: 'BPI', kind: 'bank', start: 5000 }, { id: 'card', name: 'Visa', kind: 'credit', start: 0, limit: 20000 }],
    tx: [tx({ acct: 'card', amt: 1000 }), tx({ type: 'xfer', acct: 'bank', to: 'card', amt: 1000, cat: '' })],
  });
  assert.strictEqual(C.acctBal(S, 'card'), 0);
  assert.strictEqual(C.acctBal(S, 'bank'), 4000);
  assert.strictEqual(C.msum(S.tx, 'out'), 1000);
});

test('card purchase alone shows as owed on the card', () => {
  const S = C.sanitize({ accts: [{ id: 'card', name: 'Visa', kind: 'credit', start: 0 }], tx: [tx({ acct: 'card', amt: 1000 })] });
  assert.strictEqual(C.acctBal(S, 'card'), 1000);
});

test('transfer with missing or same account is dropped', () => {
  const S = C.sanitize({ tx: [tx({ type: 'xfer', acct: 'cash', to: 'cash' }), tx({ type: 'xfer', acct: 'cash', to: 'nope' })] });
  assert.strictEqual(S.tx.length, 0);
});

test('debt payment moves money on its account but is not spending', () => {
  const S = C.sanitize({ debts: [{ id: 'd1', kind: 'owe', who: 'Ana', amt: 500, pays: [{ id: 'p1', amt: 200, ts: '2026-12-02T09:00', acct: 'cash' }] }] });
  assert.strictEqual(C.acctBal(S, 'cash'), -200);
  assert.strictEqual(C.msum(S.tx, 'out'), 0);
  assert.strictEqual(C.debtLeft(S.debts[0]), 300);
});

test('borrowed money linked to an account adds to it', () => {
  const S = C.sanitize({ debts: [{ id: 'd1', kind: 'owe', who: 'Ana', amt: 500, acct: 'cash', pays: [] }] });
  assert.strictEqual(C.acctBal(S, 'cash'), 500);
});

test('payDebt caps at what is left and rounds to centavos', () => {
  const S = C.sanitize({ debts: [{ id: 'd1', kind: 'owe', who: 'Ana', amt: 500, pays: [] }] });
  assert.strictEqual(C.payDebt(S, 'd1', 200.005, 'cash', '2026-12-03T09:00'), 200.01);
  assert.strictEqual(C.payDebt(S, 'd1', 9999, '', '2026-12-04T09:00'), 299.99);
  assert.strictEqual(C.debtLeft(S.debts[0]), 0);
  assert.strictEqual(C.payDebt(S, 'd1', 5, '', '2026-12-05T09:00'), 0);
});

test('cleanRates keeps only 3-letter codes with positive numbers', () => {
  assert.deepStrictEqual(C.cleanRates({ result: 'success', rates: { USD: 0.017, '<x>': 1, EUR: -1, JPY: 'a' } }), { USD: 0.017 });
  assert.strictEqual(C.cleanRates({ result: 'error' }), null);
});

test('debtEffect says how deleting a debt moves each account', () => {
  const S = C.sanitize({ accts: [{ id: 'cash', name: 'Cash', kind: 'cash' }, { id: 'gc', name: 'GCash', kind: 'wallet' }],
    debts: [{ id: 'd1', kind: 'owe', who: 'Bo', amt: 500, acct: 'gc', pays: [{ id: 'p1', amt: 500, ts: '2026-12-02T09:00', acct: 'cash' }] }] });
  assert.deepStrictEqual(C.debtEffect(S, 'd1'), { cash: 500, gc: -500 });
  assert.deepStrictEqual(C.debtEffect(S, 'nope'), {});
});
