# Clean Freaks calendar setup

The updated dashboard includes a calendar planner for existing website bookings and owner-created calendar items.

## 1. Apply the database migration

In the Supabase project, open **SQL Editor**, paste the contents of `supabase/calendar-items-migration.sql`, and run it. This creates the `calendar_items` table and authenticated dashboard access policies.

## 2. Deploy the calendar email function

From the project directory, deploy the new Edge Function:

```bash
supabase functions deploy calendar-notification
```

The function uses the existing Supabase project secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and optionally `SENDING_EMAIL` (defaults to the Clean Freaks bookings sender). The Resend sender domain must already be verified. The function sends an email only for calendar items of type `booking` that have a customer email address. Internal business events do not send customer emails.

## 3. Calendar use

- Double-click / double-tap a date to open the add form for a customer booking or business event.
- The **Add event / booking** button opens the same form.
- Enter a customer email for manually entered WhatsApp or phone bookings to send the initial status email.
- Open an item to edit its details, status, colour or notes.
- Drag an appointment to another date. Existing website bookings use the existing `booking-management` function; owner-created calendar bookings are updated in `calendar_items` and trigger a reschedule email if an email is saved.
- Pick any event colour with the colour selector.
- The export button downloads an `.ics` calendar file that can be imported into Google Calendar or Outlook.

## Google Calendar / Outlook connection limitation

The included `.ics` export is a one-time calendar export/import. It is not live or two-way synchronisation. Live sync requires the business owner's Google or Microsoft account to authorise an OAuth application, plus provider-specific API credentials, refresh-token storage and sync handling. Those account credentials and permissions are not included in this website project, so the update does not pretend that a live connection exists.

## Important

The website must be deployed with the updated `admin.html`, `admin.js`, `admin.css`, `styles.css`, and the new `supabase/functions/calendar-notification/` function. The migration and function deployment are required for persistent owner-created items and email notifications. Existing website booking records remain in the existing `bookings` table.
