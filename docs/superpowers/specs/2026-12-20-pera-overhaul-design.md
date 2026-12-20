# Pera overhaul: design

## Why
Pera is the owner's personal peso money tracker, used on a phone as a PWA. Data lives only in the
browser (localStorage). The owner wants it to feel designed (not AI-generated), to handle every way
they pay (cash, e-wallets, bank, credit cards) without counting anything twice, to track debts
better, to scan receipts with the phone camera, and to be safe as a public web app.

## Goals
1. Accounts: every money movement belongs to an account; balances per account.
2. Credit cards: card spending is spending once; paying the card is a transfer, never a second expense.
3. Debts: partial payments, payment history, remaining amount, linked to an account.
4. Receipt scan: camera photo -> on-device OCR -> pre-filled Add form the user confirms.
5. UI/UX redesign with its own character, keeping every current feature and the colour themes.
6. Security: close the XSS paths, add a strict CSP, fix the broken PWA file names.

## Non-goals
- No server, login, sync or cloud AI (an API key in a public static site would be exposed).
- No bank integrations or automatic imports.
- No app PIN or encryption (not asked; noted as a follow-up).

## Anti-goals
- Losing or corrupting existing data in localStorage `pera_v1`. Old data must migrate on load.
- A credit-card purchase, its card payment, or a debt payment ever showing as two expenses.
- Loading the OCR engine on normal app start (it is several MB; load only when scanning).

## Approaches
**Receipt reading**
- On-device OCR with Tesseract.js (picked by the owner): free, private, offline after first scan;
  weaker on crumpled receipts, so the user always confirms the pre-filled values.
- Claude vision API with the user's own key: more accurate, but the key would live in a public
  web app's browser storage and photos leave the phone. Rejected by the owner.

**Credit cards and transfers**
- Transfers as their own entry type (picked): spending is counted when the card is swiped; paying
  the bill moves money between accounts and is excluded from income/expense totals.
- Card payments as expenses with purchases hidden: loses per-purchase categories. Rejected.

## Design
**Data (migrated in place, same storage key)**
- `S.accts = [{id, name, kind: cash|wallet|bank|credit, start, limit?, dueDay?}]`. Default one
  "Cash" account. Old entries without `acct` get the Cash account.
- Entries gain `acct`. New type `xfer` with `from`, `to`. New type `debt` (a debt payment or a
  borrowed/lent movement) with `dir: in|out` and `debt` id.
- Income/expense stats, budgets, charts and the AI summary count only `in` and `out`.
- Account balance = start + in - out + debt in - debt out +/- transfers. For a credit card the
  number shown is "owed" = start + out - in - transfers in.
- Debts gain `pays: [{id, amt, ts, acct}]`. Remaining = amount - paid. Settled when remaining <= 0.
  Paying records a `debt` entry on the chosen account. Old `done` debts migrate to one full payment.
- Subscriptions gain `acct`; Mark paid logs the expense on that account.

**Home** shows available money (non-card accounts), card debt, and per-account balances.

**Receipt scan**: a Scan button in the Add sheet opens the camera (`capture=environment`). The photo
is downscaled and greyscaled on a canvas, read by Tesseract.js (self-hosted under `vendor/`,
loaded on first use), then parsed for total, date, store and a guessed category. The form opens
pre-filled with "Check these before saving".

**Security**
- Move script and styles to `app.js` / `app.css`; CSP meta: `default-src 'self'`, `script-src 'self'
  'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `connect-src 'self' https://open.er-api.com`,
  `img-src 'self' data: blob:`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`.
- Every loaded or imported state goes through one sanitizer (types coerced, enums whitelisted,
  ids/dates format-checked, sizes capped). Ids and dates are also escaped where rendered.
- Exchange-rate responses: only `^[A-Z]{3}$` keys with positive finite numbers are kept.
- Rename `sw (1).js`, `manifest (1).json`, icons to the names the page uses.
- Host-level headers (`frame-ancestors`, HSTS) depend on where it is hosted: listed for the owner.

## Left to the builder
Visual direction (via the unslop skill), the receipt parsing heuristics, layout of the new
Accounts and debt screens, wording.
