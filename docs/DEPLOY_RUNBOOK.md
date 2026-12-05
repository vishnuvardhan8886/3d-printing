# Deploy Runbook — VIFORGE 3D

## Pre-flight (before any deploy)
- [ ] `npx tsc --noEmit` exits `0`
- [ ] `git status` shows no uncommitted changes to `src/` or `supabase/` (and `.env.local` is gitignored)
- [ ] All 5 `TODO(security)` items reviewed:
  - `src/lib/ordersStore.ts:1028` — Multi-instance refund serialization (worker queue or full DB-side refund)
  - `src/lib/productsStore.ts:815` — Local JSON stock fallback (`ALLOW_LOCAL_STOCK_FALLBACK` must be unset in prod)
  - `src/app/api/auth/login/route.ts:66` & `register/route.ts:67` — Explicit CSRF tokens for cookie-auth mutations
  - `src/lib/apiError.ts:3` — `safeJson(req)` + `zod` schema validation on `req.json()`
  - `next.config.mjs:2` — Upgrade Next.js `14.2.35` &rarr; `15.x` for `GHSA-h25m-26qc-wcjf`

---

## Staging Deploy (single-instance Node.js)

### Step 1 — Apply migrations
```bash
npx supabase start          # Docker Desktop must be running
npx supabase db push        # applies 001 → 006
```

### Step 2 — Runtime Security Verification
- [ ] **Profiles role lock**: With an authenticated customer JWT, execute `UPDATE profiles SET role = 'admin' WHERE id = auth.uid();` &rarr; must fail with `SQLSTATE 42501`.
- [ ] **Quotes financial lock**: With a customer JWT, `UPDATE quotes SET total_amount = 1.00 WHERE id = '<own-quote>';` &rarr; `42501`; `UPDATE quotes SET status = 'accepted' WHERE id = '<own-quote>';` &rarr; `UPDATE 1`.
- [ ] **Atomic stock RPC**: Run two concurrent `reserve_product_stock('<uuid>', 1)` calls on a product with `stock_quantity = 1` &rarr; exactly one succeeds (`0`), one raises `INSUFFICIENT_STOCK`.
- [ ] **Made-to-order stock**: `reserve_product_stock('<mto-uuid>', 1)` returns `NULL` without error.
- [ ] **Refund RPC privileges**: Verify `process_refund_atomic` and `acquire_refund_lock` succeed for `service_role` and are denied (`42501`) for `authenticated`.
- [ ] **Admin cookie flags**: Log in via `/admin/login` and verify in DevTools &rarr; Application &rarr; Cookies that `admin_session` has `HttpOnly ✓`, `SameSite=Lax`, and `Secure ✓` (under HTTPS).
- [ ] **No order-ID enumeration / IDOR**:
  ```bash
  curl -i -X POST http://localhost:3000/api/checkout/record-failure -H "Content-Type: application/json" -d '{"orderId":"any"}'   # → 403 {"error":"Forbidden"}
  curl -i http://localhost:3000/api/orders/any/tracking                                                                          # → 403 {"error":"Forbidden"}
  curl -i http://localhost:3000/api/materials/market-prices/1/history                                                            # → 401 {"error":"Unauthorized"}
  ```
- [ ] **500 error sanitization**: Force a `500` (e.g. invalid Supabase URL) &rarr; response body is `{"success":false,"error":"Internal server error"}`.
- [ ] **Refund lock**: Two concurrent `POST /api/orders/<id>/refund` calls on the same order serialize (`withRefundLock(order.id)`); two different orders proceed in parallel.

### Step 3 — Boot Staging Server
- Bash:
  ```bash
  npm run build
  NODE_ENV=production npm run start
  ```
- Windows PowerShell:
  ```powershell
  npm run build
  $env:NODE_ENV="production"; npm run start
  ```

### Step 4 — End-to-end smoke test
Run this manually through the deployed app (not curl) to confirm the full money flow works:
- [ ] Admin login &rarr; create a test product (`made-to-order = false`, `stock = 5`)
- [ ] Admin login &rarr; create a test product (`made-to-order = true`, `stock = 0`)
- [ ] Customer flow: buy the in-stock product &rarr; verify stock decremented to `4` in DB
- [ ] Customer flow: buy the made-to-order product &rarr; verify no stock error, order created
- [ ] Admin login &rarr; refund the in-stock order (full amount) &rarr; verify Razorpay dashboard shows 1 refund
- [ ] Admin login &rarr; refund the made-to-order order (partial) &rarr; verify Razorpay shows 1 refund
- [ ] Try to refund the in-stock order again for more than was paid &rarr; expect rejection
- [ ] Partial refund correctness: refund 30% of an order, then refund 40%, then try to refund 40% more &rarr; first two succeed, third is rejected (proves cap is not inverted)
- [ ] Verify Postgres `payments` table has TWO rows with status='refunded' for the order, each with `amount` = the refunded portion (not the full original payment)
- [ ] Check server logs: no PII (email, phone, address) in `console.error` output
- [ ] Check server logs: no stack traces in HTTP 500 responses (curl a forced error)

---

## Production Deploy (multi-instance / serverless)

### Step 5a — Environment variable audit
- [ ] `NEXT_PUBLIC_*` env vars contain ONLY public config (Supabase URL, anon key, Razorpay key ID, site URL). Grep the build output:
  ```bash
  grep -rn "NEXT_PUBLIC_" .next/static/ | grep -v "supabase.co\|razorpay.com"
  ```
  Any hit for `SERVICE_ROLE`, `ADMIN_JWT_SECRET`, or `RAZORPAY_KEY_SECRET` in `NEXT_PUBLIC_*` is a CRITICAL leak &mdash; fix before deploy.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is set server-side only (never prefixed `NEXT_PUBLIC_`).
- [ ] `ADMIN_JWT_SECRET` is set and &ge; 32 chars, different from staging.
- [ ] `ALLOW_LOCAL_STOCK_FALLBACK` is **NOT** set in the production env.
- [ ] Set required production secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `CRON_SECRET`.

### Step 5b — Log PII audit
- [ ] Run a test checkout and check server logs for customer email, phone, address, or full request bodies.
- [ ] Grep the codebase for `console.log`/`console.error` printing `req.body` or `customer` objects:
  ```bash
  grep -rn "console\.\(log\|error\).*req\.body\|console\.\(log\|error\).*customer" src/
  ```
  Any hit must be reviewed &mdash; logging PII to prod logs is a compliance issue.

### Step 6 — Close multi-instance TODOs & Edge WAF
- [ ] All Staging Deploy & smoke test checks pass.
- [ ] **Single-instance OR Redis + Refund Queue**:
  - Either run as a single-instance Node.js container/VPS, OR
  - Replace in-memory rate limiters (`src/middleware.ts`, `src/lib/rateLimit.ts`) with `@upstash/ratelimit` + Redis, and move `processOrderRefund` to a serialized per-`order_id` worker queue / DB-side refund RPC.
- [ ] **Edge WAF**: Configure reverse proxy / Cloudflare to enforce body size limits and strip bodies on `GET` requests (compensating control for `GHSA-h25m-26qc-wcjf` until Next.js `15.x` upgrade).
- [ ] **Pre-GA / Next Window**: Add explicit CSRF tokens on cookie-authenticated mutations, add `safeJson` + `zod` schemas, and upgrade Next.js to `15.x`.

---

## Rollback

### If migration push fails mid-way
- In staging: `npx supabase db reset` (drops all data, re-runs `001`–`006`). Acceptable in staging only.
- In production: never reset. Write a NEW migration (`007_rollback_<name>.sql`) that reverts the specific change. Migrations are append-only in prod.

### If a runtime check fails (e.g. role escalation test returns success)
- STOP. Do not proceed to application deploy.
- The failing migration is the problem. Inspect the error, write a corrective migration, re-push. Do not edit prior migrations &mdash; add a new one.

### If the app deploys but refunds break
- Disable refunds at the Razorpay dashboard level (Settings &rarr; Refunds) while investigating. This is the safest kill-switch &mdash; no code change required.
- Check logs for `[refund] process_refund_atomic failed` or `REFUND_LOCK_FAILED`.
- If `withRefundLock` deadlocks, restart the Node process (lock is in-memory).

### If `ALLOW_LOCAL_STOCK_FALLBACK` was accidentally set in prod
- Unset the env var and restart. The next stock reservation will throw if Supabase is unreachable (fail-closed) instead of silently using local JSON.
