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
