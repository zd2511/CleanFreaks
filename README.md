# Clean Freaks website refresh

The public website has been rebuilt as separate pages:
- `index.html` Home
- `services.html` Services and correct standard pricing
- `how-it-works.html` How It Works
- `about.html` About Us
- `contact.html` Contact Us
- `booking.html` Online booking form

The existing Supabase booking RPC and `booking-notification` Edge Function are retained. The booking form still invokes the existing backend and sends the customer acknowledgement and business notification through the deployed function.

## Brand assets
The supplied Clean Freaks logo and two supplied campaign images are in `assets/`. An additional matching cleaning-team image was generated for supporting sections.

## Configuration
`config.js` retains the existing Supabase project URL and publishable key. The public contact email is set to `bookings@clean-freaks.co.za`. WhatsApp links open WhatsApp's generic enquiry flow until the business number is available.

## Pricing
Standard cleaning:
- 1 bedroom: R250
- 2 bedrooms: R300
- 3 bedrooms: R400
Prices include ironing and cupboard packing. Spring cleaning is R200 extra.

An optional SQL migration is included at `supabase/service-pricing-migration.sql` to refresh the service records used by future dashboard service-management features. It does not modify existing bookings. Run it separately in Supabase SQL Editor if you want those service records updated.

## Admin
The `CF` footer link leads to the redesigned `admin.html` business dashboard. The dashboard includes booking management, customer contacts, editable pricing and specials, invoice tracking, and business invoice settings.

## Publish
Upload the contents of this folder to the existing GitHub Pages repository root. Do not upload `node_modules`. Keep the existing Supabase Edge Function deployed in Supabase; the source copy is included for project continuity.


## Automated administrator booking updates
The admin dashboard now calls the separate `booking-management` Supabase Edge Function when an administrator saves booking changes. The function verifies the signed-in user against `public.admin_users`, updates the booking using server-side credentials, and sends a Resend email for customer-visible status or appointment date/time changes. Internal notes are never included in customer emails.

Deploy from the project folder with:

```powershell
npx.cmd supabase functions deploy booking-management
```

The function uses the standard Supabase Edge Function environment values `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`, plus the existing `RESEND_API_KEY` and `SENDING_EMAIL` secrets. Keep the service-role key and Resend key in Supabase Function Secrets only; never put them in `config.js` or browser code. `SENDING_EMAIL` must be a sender identity verified with Resend (for example `Clean Freaks <bookings@clean-freaks.co.za>`).

The existing `booking-notification` function is unchanged and continues to handle new booking acknowledgement emails.

## Business dashboard, editable pricing and PDF invoices
The dashboard has been upgraded to the Clean Freaks cyan, pink, navy and white palette. It includes Overview, Bookings, Customers, Pricing & Specials, Invoices and Business Settings. The owner can change standard prices and a dated special without editing frontend code.

### Confirmed pricing and quotation rules
- 1 bedroom: R250
- 2 bedrooms: R300
- 3 bedrooms: R400
- Spring cleaning: add the configured surcharge (initially R200)
- 4 bedrooms and above: quote required; no automatic price is assigned.
- A custom agreed amount must be entered by the owner before a quote-required booking can be confirmed.

The public booking form now removes the bathroom selector and displays a live price preview. The booking RPC calculates and saves the agreed amount and a pricing snapshot when the request is submitted. The browser never decides the stored booking price.

### Required database migration — do this before publishing the updated frontend
1. Open the Clean Freaks project in Supabase.
2. Open SQL Editor and create a new query.
3. Copy the complete contents of `supabase/clean-freaks-management-migration.sql` into the editor.
4. Run it once and confirm it completes without errors.

This is an additive migration. It adds pricing, special-offer and invoice-settings tables, adds invoice/quote fields to bookings, applies RLS policies, and replaces the public booking RPC with a pricing-aware version. It does not drop existing bookings, users, or the existing notification function.

### Deploy the updated booking-management function
From the local project root in PowerShell:

```powershell
npx.cmd supabase functions deploy booking-management
```

The function continues to verify the signed-in administrator against `public.admin_users`. It creates a PDF invoice and attaches it to the Resend email when a booking is confirmed for the first time. Invoice settings are saved as a snapshot on the booking so later business-setting changes do not alter an already-issued invoice. The Invoices section includes a resend action that reuses the saved invoice snapshot. Do not expose service-role or Resend secrets in browser files. The existing `booking-notification` function is intentionally unchanged.

### Recommended rollout order
1. Run the SQL migration.
2. Deploy `booking-management`.
3. Upload the updated website files to the existing GitHub Pages repository, preserving its existing `CNAME` file and repository settings.
4. Sign in to the admin dashboard, review the initial prices and invoice settings, and save the business contact/payment details.
5. Submit a test booking for 1, 2, 3 and 4 bedrooms. Confirm 4+ displays quote-required and no amount is prefilled. Test invoice delivery using a controlled test customer email before relying on it for live bookings.


## December 2026 website refinements
- Homepage hero now has an eager-loaded image and a fallback image if the primary asset fails.
- The service-area map image is explicitly layered above its background, with a JPG fallback if the SVG cannot be loaded.
- Homepage gallery imagery now focuses on laundry, ironing and cleaning rather than generic living-room interiors.
- How It Works now uses a newly generated, brand-matched cleaning photograph.
- Successful booking submission now opens an animated confirmation dialog with a close control.
- Invoice dashboard now includes search, status filtering and summary totals.

Read `INVOICE-AUDIT-IMPORTANT.md` before relying on invoice sending. The supplied archive is missing the `booking-management` Edge Function source and the `clean-freaks-management-migration.sql` migration referenced by this README, so the invoice backend cannot be verified from this ZIP alone.
