# Clean Freaks — Website + booking management starter

A responsive static website with a multi-step booking request form, Supabase database, private admin dashboard, email notification Edge Function and WhatsApp click-to-chat. Designed as a GitHub Pages frontend with Supabase providing the backend.

## Project files

- `index.html`, `styles.css`, `app.js` — public website and booking form.
- `admin.html`, `admin.css`, `admin.js` — private admin sign-in and booking dashboard.
- `config.js` — public Supabase URL/key and business contact configuration.
- `supabase/schema.sql` — database tables, row-level security and starter service records.
- `supabase/functions/booking-notification/index.ts` — server-side email notifications via Resend.
- `privacy.html`, `terms.html` — starter policy pages; business/legal review required.

## 1. Create the Supabase backend

1. Create a project at Supabase.
2. Open **SQL Editor** and run all of `supabase/schema.sql`.
3. In **Authentication → Providers**, keep Email enabled. Disable public sign-ups in Authentication settings.
4. In **Authentication → Users**, create the business owner's admin user with their real email and a strong password.
5. Copy that user's UUID and run the final commented `insert into public.admin_users...` statement in SQL Editor, replacing the placeholder UUID.
6. In **Project Settings → API**, copy the Project URL and the `anon` / publishable key. Put them in `config.js`. Never put the `service_role` key in this file or in GitHub.

The SQL uses Row Level Security. Anonymous visitors can submit pending booking requests through a narrowly scoped database function and read active service listings. The public is not granted permission to read booking rows. Only the UUIDs explicitly added to `admin_users` can read or update bookings and manage services.

## 2. Configure business details

Edit `config.js`:

- `supabaseUrl`: Supabase Project URL.
- `supabaseAnonKey`: Supabase anon/publishable key (safe for browser use when RLS is correctly configured).
- `whatsappNumber`: business WhatsApp number in international format, digits only. Example format: `27821234567`.
- `contactEmail`: public business email.

Update the copy, photos, services, contact details, service area, cancellation policy and actual operating information before launch. Current brand palette and marketing copy are a proposed starting point, not verified business facts. Replace stock images with licensed business photography where possible.

## 3. Configure booking emails (Resend + Supabase Edge Function)

The booking is saved to Supabase first. The frontend then invokes the Edge Function. If email fails, the booking remains saved and visible in the dashboard.

1. Create a Resend account and verify the sending domain you intend to use.
2. Install the Supabase CLI and authenticate: `supabase login`.
3. Link the project: `supabase link --project-ref YOUR_PROJECT_REF`.
4. Set Edge Function secrets (never commit these):

```bash
supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
supabase secrets set BUSINESS_NOTIFICATION_EMAIL=owner@example.com
supabase secrets set EMAIL_FROM="Clean Freaks <bookings@your-verified-domain.com>"
```

5. Deploy: `supabase functions deploy booking-notification`.

The function uses the Supabase service-role key only inside the Edge Function environment. Do not expose it in browser code. Verify your Resend sender domain before sending real messages. For production, consider adding CAPTCHA/Turnstile and rate limiting to reduce automated form abuse.

## 4. Preview locally

Because the site uses browser JavaScript and remote services, run it from a local web server rather than opening the HTML file directly. For example, from this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. Test a complete booking with your own details and confirm that it appears in Supabase and `/admin.html`.

## 5. Deploy with GitHub Pages

1. Create a GitHub repository, for example `clean-freaks-website`.
2. Upload the contents of this folder to the repository root (not the parent folder).
3. Open **Settings → Pages**.
4. Choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Wait for the published Pages URL and test it on desktop and mobile.
6. For a custom domain, add it in GitHub Pages settings and configure the DNS records with the domain provider. Enable HTTPS after DNS verification.

This is a static frontend, so GitHub Pages does not run PHP or a private server. Supabase handles database/authentication and the Edge Function handles email. The Supabase URL and anon key are browser-visible by design; RLS is the security boundary.

## 6. Important launch checks

- Replace every placeholder in `config.js` and business content.
- Add only authorised staff to `admin_users`.
- Confirm public sign-ups are disabled and admin login works.
- Confirm anonymous users cannot select bookings or write admin notes (test with a non-admin browser session).
- Test date validation, invalid fields, duplicate submissions, mobile layout and email delivery.
- Configure a real WhatsApp number and verify the prefilled message.
- Set actual opening hours, service areas, service descriptions and policies with the business.
- Add CAPTCHA/Turnstile, monitoring and a backup/retention process before high-volume production use.
- The current availability picker collects preferred dates; it does not yet enforce live capacity or prevent appointment overlaps. Requests stay pending until the owner reviews them.
- The admin dashboard currently manages booking status and internal notes. Service records can be edited in Supabase Table Editor; a visual service editor, calendar, customer CRM, capacity rules and recurring schedule automation are later enhancements.

## Technical notes

No payment gateway is connected. No automatic WhatsApp message is sent by the business; the customer can open WhatsApp with a prefilled message and press Send. Email delivery depends on correct Resend/domain configuration. Privacy and terms pages are starter text and must be reviewed for the actual business and applicable law before launch.
