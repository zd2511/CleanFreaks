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
The subtle `CF` footer link leads to the existing `admin.html` login. The existing admin dashboard files are retained for the later dashboard design phase.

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
