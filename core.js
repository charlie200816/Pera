// Pure logic shared by the app (window.PeraCore) and the Node tests.
(function (root) {
  const ID = /^[a-z0-9]{1,24}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, TS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
  const KINDS = ['cash', 'wallet', 'bank', 'credit'];
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
  const r2 = n => Math.round(n * 100) / 100;
  const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : null;
  const amt = v => { const n = num(v, 0.005, 1e9); return n === null ? null : r2(n); };
  const id = v => typeof v === 'string' && ID.test(v) ? v : uid();
  const ts = v => typeof v === 'string' && TS.test(v) ? v.slice(0, 16) : null;
  const day = v => typeof v === 'string' && DAY.test(v) ? v : '';
  const pick = (v, list, d) => list.includes(v) ? v : d;
  const nowL = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

  const DEF = {
    tx: [], accts: [{ id: 'cash', name: 'Cash', kind: 'cash', start: 0 }],
    cats: ['Food', 'Transport', 'School', 'Home', 'Shopping', 'Subscriptions'], subs: [], budgets: {}, debts: [],
    theme: 'auto', pal: 'default', name: '', sound: true, vol: .6, alerts: true, seen: [], hide: false, cp: 'month',
    cur: 'USD', rates: { USD: .0172, EUR: .0158, JPY: 2.6, KRW: 23.5, SGD: .0224, GBP: .0133, AUD: .0265, CAD: .0239, CNY: .123, AED: .063 }, ratesAt: null,
  };

  function rateMap(o) {
    const r = {};
    if (o && typeof o === 'object') for (const k of Object.keys(o)) if (/^[A-Z]{3}$/.test(k) && num(o[k], 1e-9, 1e9) !== null) r[k] = o[k];
    return Object.keys(r).length ? r : null;
  }
  const cleanRates = j => j && j.result === 'success' ? rateMap(j.rates) : null;

  // Every load and every import goes through here: anything that is not the expected shape is dropped or reset.
  function sanitize(raw) {
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const arr = (v, cap) => Array.isArray(v) ? v.slice(0, cap).filter(x => x && typeof x === 'object') : [];
    const S = {};
    S.accts = arr(o.accts, 50).map(a => ({
      id: id(a.id), name: str(a.name, 30) || 'Account', kind: pick(a.kind, KINDS, 'cash'),
      start: r2(num(a.start, -1e9, 1e9) || 0), limit: amt(a.limit) || 0, dueDay: num(a.dueDay, 1, 31) || 0,
    }));
    if (!S.accts.length) S.accts = DEF.accts.map(a => Object.assign({}, a));
    const ok = new Set(S.accts.map(a => a.id)), first = S.accts[0].id;
    const acct = v => ok.has(v) ? v : first, optAcct = v => ok.has(v) ? v : '';

    S.cats = [...new Set(arr2(o.cats, DEF.cats).map(c => str(c, 30)).filter(Boolean))].slice(0, 60);
    S.tx = arr(o.tx, 20000).map(t => {
      const type = pick(t.type, ['in', 'out', 'xfer'], null), a = amt(t.amt), when = ts(t.ts);
      if (!type || a === null || !when) return null;
      const x = { id: id(t.id), type, amt: a, note: str(t.note, 120), ts: when, cat: type === 'out' ? str(t.cat, 30) : '', acct: acct(t.acct) };
      if (type === 'xfer') { if (!ok.has(t.acct) || !ok.has(t.to) || t.acct === t.to) return null; x.to = t.to; }
      return x;
    }).filter(Boolean);
    S.subs = arr(o.subs, 500).map(s => {
      const a = amt(s.amt), due = day(s.due);
      if (a === null || !due) return null;
      return { id: id(s.id), name: str(s.name, 60) || 'Subscription', amt: a, cat: str(s.cat, 30), due, every: pick(s.every, ['week', 'month', 'year'], 'month'), lead: num(s.lead, 0, 30) || 0, acct: acct(s.acct) };
    }).filter(Boolean);
    S.debts = arr(o.debts, 1000).map(d => {
      const a = amt(d.amt);
      if (a === null) return null;
      let pays = arr(d.pays, 500).map(p => { const pa = amt(p.amt), pt = ts(p.ts); return pa === null || !pt ? null : { id: id(p.id), amt: pa, ts: pt, acct: optAcct(p.acct) }; }).filter(Boolean);
      if (d.done === true && !pays.length) pays = [{ id: uid(), amt: a, ts: ts(d.paidAt) || nowL(), acct: '' }];
      return { id: id(d.id), kind: pick(d.kind, ['owe', 'owed'], 'owe'), who: str(d.who, 40) || 'Someone', amt: a, note: str(d.note, 80), due: day(d.due), acct: optAcct(d.acct), pays };
    }).filter(Boolean);
    S.budgets = {};
    if (o.budgets && typeof o.budgets === 'object') for (const k of Object.keys(o.budgets).slice(0, 60)) { const v = amt(o.budgets[k]); if (v !== null && str(k, 30)) S.budgets[str(k, 30)] = v; }
    S.theme = pick(o.theme, ['auto', 'light', 'dark'], 'auto');
    S.pal = typeof o.pal === 'string' && /^[a-z]{1,12}$/.test(o.pal) && o.pal !== 'claude' ? o.pal : 'default';
    S.name = str(o.name, 24);
    S.sound = typeof o.sound === 'boolean' ? o.sound : true;
    S.alerts = typeof o.alerts === 'boolean' ? o.alerts : true;
    S.hide = o.hide === true;
    S.vol = num(o.vol, 0, 1) ?? .6;
    S.seen = arr2(o.seen, []).filter(x => typeof x === 'string').map(x => x.slice(0, 80)).slice(-300);
    S.cp = pick(o.cp, ['day', 'week', 'month', 'year'], 'month');
    S.cur = typeof o.cur === 'string' && /^[A-Z]{3}$/.test(o.cur) ? o.cur : 'USD';
    S.rates = rateMap(o.rates) || Object.assign({}, DEF.rates);
    S.ratesAt = typeof o.ratesAt === 'string' && !isNaN(Date.parse(o.ratesAt)) ? o.ratesAt : null;
    return S;
  }
  function arr2(v, d) { return Array.isArray(v) ? v.slice(0, 500) : d.slice(); }

  const msum = (a, t) => a.filter(x => x.type === t).reduce((s, x) => s + x.amt, 0);
  const debtPaid = d => r2(d.pays.reduce((s, p) => s + p.amt, 0));
  const debtLeft = d => Math.max(0, r2(d.amt - debtPaid(d)));

  // Money flowing into the account (+) or out (-). Cards report what is owed, so their sign flips.
  function acctBal(S, aid) {
    const a = S.accts.find(x => x.id === aid);
    if (!a) return 0;
    let f = 0;
    for (const t of S.tx) {
      if (t.type === 'in' && t.acct === aid) f += t.amt;
      else if (t.type === 'out' && t.acct === aid) f -= t.amt;
      else if (t.type === 'xfer') { if (t.acct === aid) f -= t.amt; if (t.to === aid) f += t.amt; }
    }
    for (const d of S.debts) {
      const owe = d.kind === 'owe';
      if (d.acct === aid) f += owe ? d.amt : -d.amt;
      for (const p of d.pays) if (p.acct === aid) f += owe ? -p.amt : p.amt;
    }
    return r2(a.kind === 'credit' ? a.start - f : a.start + f);
  }

  function payDebt(S, did, a, acc, when) {
    const d = S.debts.find(x => x.id === did);
    if (!d) return 0;
    const n = Math.min(r2(a) || 0, debtLeft(d));
    if (!(n > 0)) return 0;
    d.pays.push({ id: uid(), amt: n, ts: ts(when) || nowL(), acct: S.accts.some(x => x.id === acc) ? acc : '' });
    return n;
  }

  const api = { DEF, sanitize, cleanRates, acctBal, msum, debtLeft, debtPaid, payDebt, uid, r2, nowL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PeraCore = api;
})(this);
