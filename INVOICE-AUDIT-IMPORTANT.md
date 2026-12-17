# Invoice system audit — important before publishing

The supplied ZIP contains the invoice dashboard interface and calls a Supabase Edge Function named `booking-management`.

However, this ZIP does **not** contain:
- `supabase/functions/booking-management/index.ts`
- `supabase/clean-freaks-management-migration.sql`

The README refers to both files, but they are absent from this archive. The dashboard therefore cannot be fully verified from this source package alone. The invoice send/resend buttons depend on the deployed `booking-management` function, and the invoice settings/fields depend on the database migration.

The frontend improvements in this package add invoice search, status filtering and summary totals. They do not alter the existing invoice email logic or database schema.

**Do not assume invoice delivery is working solely because the dashboard loads.** Before relying on it, verify that the deployed Edge Function exists and that the invoice migration has been applied in the linked Supabase project. If you provide the actual deployed function source and migration (or the complete current project ZIP), the invoice generation, PDF attachment, persistence, resend and security checks can be audited end-to-end.
