# Live Supabase RLS Verification Runbook

Once Docker Desktop is running on the host:

1. Start local Supabase and push all migrations (including `004_fix_profile_role_escalation.sql` and `005_atomic_stock_reserve.sql`):
   ```bash
   npx supabase start
   npx supabase db push
   ```

2. Verify `profiles` role escalation is blocked (`SQLSTATE 42501`):
   - Connect with an authenticated customer JWT / role (`SET LOCAL ROLE authenticated; SET LOCAL request.jwt.claim.sub = '<customer-uuid>';`)
   - Run:
     ```sql
     UPDATE profiles SET role = 'admin' WHERE id = auth.uid();
     ```
   - Expected: `ERROR: 42501: permission denied for table profiles` (or RLS policy violation).

3. Verify `quotes` financial column lock (`SQLSTATE 42501`):
   - Benign update: `UPDATE quotes SET status = 'accepted' WHERE id = '<own-quote>';` -> `UPDATE 1`
   - Tampered update: `UPDATE quotes SET total_amount = 1.00 WHERE id = '<own-quote>';` -> `42501`

4. Verify `reserve_product_stock` atomicity:
   - Run two concurrent calls to `reserve_product_stock('<product-uuid>', 1)` when `stock_quantity = 1`.
   - Expected: exactly one succeeds returning `0`; the second raises `INSUFFICIENT_STOCK`.
