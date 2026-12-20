# Pera Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Accounts + credit cards + better debts, on-device receipt scanning, a redesigned UI, and a hardened static PWA.

**Architecture:** Static PWA, no build step. Pure logic (sanitize/migrate, balances, receipt parsing, rate cleaning) lives in `core.js`, which runs in the browser (global `PeraCore`) and in Node (`module.exports`) so it can be tested with `node --test`. `app.js` is the UI; `scan.js` lazy-loads self-hosted Tesseract.js.

**Tech Stack:** Vanilla HTML/CSS/JS, localStorage, Service Worker, Tesseract.js v5 (self-hosted in `vendor/tesseract/`), Node 26 test runner.

**Spec:** `docs/superpowers/specs/2026-12-20-pera-overhaul-design.md`

## Global Constraints
- Storage key stays `pera_v1`; old data must load and migrate with no loss.
- No inline `<script>`; CSP meta exactly: `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' https://open.er-api.com; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'`.
- Only `in` and `out` entries count in income/expense totals, budgets, charts, comparisons and AI summary.
- Tesseract loads only when the user taps Scan.
- Amounts are pesos, rounded to centavos (2 dp) on save.

## Review Focus
1. Old backup / old localStorage with no `accts`, debts with `done:true` and no `pays` → loads, Cash account created, settled debt shows ₱0 remaining.
2. Malicious backup with `"id":"\"><img src=x onerror=alert(1)>"` or `type:"<b>"` → entry dropped or id regenerated; nothing rendered as HTML.
3. Card purchase ₱1,000 then ₱1,000 transfer bank→card → month spending ₱1,000 (not ₱2,000); card owed ₱0; bank −₱1,000.
4. Debt payment larger than remaining → capped at remaining.
5. Receipt OCR text with "SUBTOTAL 900.00 / VAT 108.00 / TOTAL 1,008.00 / CASH 1,100.00 / CHANGE 92.00" → total 1008, not 1100.

---

### Task 1: core.js – sanitize, migrate, balances

**Files:** Create `core.js`, `test/core.test.js`.

**Interfaces – Produces (on `PeraCore`):**
- `DEF` default state (adds `accts:[{id:'cash',name:'Cash',kind:'cash',start:0}]`).
- `sanitize(raw: any) -> State` – coerces/whitelists every field; drops invalid entries; ids must match `/^[a-z0-9]{1,24}$/` else regenerated; dates `/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/`; strings trimmed and capped (note 120, names 60); `type ∈ in|out|xfer|debt`; `kind ∈ cash|wallet|bank|credit`; caps tx at 20000. Migrates: tx without valid `acct` → first account; debt `done:true` without `pays` → one payment of full amount at `paidAt`.
- `acctBal(S, id) -> number` (for credit: amount owed, positive = owed).
- `debtLeft(d) -> number`, `isOut(tx)/flow helpers` not exported beyond these.
- `cleanRates(j) -> {CODE:number}|null`.

- [ ] Step 1: tests (`node --test test/`):
  - `sanitize({})` has `accts.length===1`, `tx` `[]`.
  - Review Focus 1, 2 (assert `!/[<>"]/.test(tx.id)` and dropped bad type), 4 is Task 3's.
  - Review Focus 3 via `acctBal`: bank start 5000, card credit; out 1000 on card; xfer 1000 bank→card ⇒ `acctBal(bank)===4000`, `acctBal(card)===0`.
  - `debt` entry `dir:'out'` ₱200 on cash ⇒ cash −200; not counted by `msum(tx,'out')`.
  - `cleanRates({result:'success',rates:{USD:.017,'<x>':1,EUR:-1}})` ⇒ `{USD:.017}`.
- [ ] Step 2: run, expect FAIL (module missing).
- [ ] Step 3: implement.
- [ ] Step 4: run, expect PASS. Commit.

### Task 2: Split files, CSP, PWA fix

**Files:** Modify `index.html`; create `app.css`, `app.js`; rename `sw (1).js`→`sw.js`, `manifest (1).json`→`manifest.json`, `icon-180 (1).png`→`icon-180.png`, `icon-512 (1).png`→`icon-512.png`.
- [ ] Move `<style>` to `app.css`, `<script>` to `app.js`; load `core.js` then `app.js` with `defer`. Add CSP meta (Global Constraints) and `<meta name="referrer" content="no-referrer">`.
- [ ] `app.js` loads state via `PeraCore.sanitize`, imports via `sanitize`, rates via `cleanRates`. Escape every interpolated id/date/enum.
- [ ] `sw.js`: cache name `pera-v3`, precache app shell (`./, index.html, app.css, core.js, app.js, scan.js, manifest.json, icons`); vendor files cached on first use.
- [ ] Verify in browser: no console CSP errors, old data shows. Commit.

### Task 3: Accounts, transfers, cards, debts UI
**Files:** `app.js`, `index.html`, `app.css`.
- Add sheet: account select; third segment "Transfer" (from/to, no category).
- Plan gets an "Accounts" tab: list with balance (cards: owed / limit, due day), add/edit/delete (delete blocked while entries use it).
- Debts: "Record payment" sheet (amount defaulting to remaining, capped; account select incl. "Not tracked"); history list; remaining shown; optional "Money moved via" account on creation (creates a `debt` entry).
- Subs: account select; Mark paid uses it.
- Home hero: Available (non-credit sum), card owed line, accounts strip.
- [ ] Add `payDebt(S, debtId, amt, acct, ts)` to `core.js` with test for Review Focus 4, then UI. Verify in browser. Commit.

### Task 4: Receipt scan
**Files:** create `scan.js`, `vendor/tesseract/*` (tesseract.min.js, worker.min.js, core wasm files, eng.traineddata.gz); `core.js` adds `parseReceipt(text) -> {amt?:number, date?:'YYYY-MM-DD', store?:string, cat?:string}`.
- [ ] Tests: Review Focus 5; date `12/18/2026` and `2026-12-18` and `Dec 18, 2026` ⇒ `2026-12-18`; store = first line with ≥3 letters that is not a keyword; `cat` guess from keywords (jollibee/mcdo/food → existing category containing "Food" if present, grab/jeep/angkas → Transport, etc.; only categories that exist in `S.cats`).
- [ ] `scan.js`: Scan button in Add sheet → `<input type=file accept=image/* capture=environment>` → canvas downscale to ≤1600px long side, greyscale → Tesseract worker (`workerPath`, `corePath`, `langPath` under `vendor/tesseract/`) → `parseReceipt` → fill form, show "Check these before saving". Progress text while reading. Errors show a toast, form stays usable.
- [ ] Verify with a sample receipt image in browser. Commit.

### Task 5: UI redesign
**Files:** `app.css`, `index.html`, `app.js` (markup strings).
- [ ] Use the unslop skill to pick a direction; keep all palettes and dark mode, keep every feature. Verify mobile 375px and desktop, light + dark. Commit.

### Task 6: Final security pass + report
- [ ] Re-grep `app.js` for `${` interpolations of non-escaped data; fix. Run tests. List host-level headers for the owner (frame-ancestors, HSTS, nosniff). Commit.
