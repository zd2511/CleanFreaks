# Clean Freaks — Google Calendar two-way sync

## What this integration does
- OAuth connection to the Google account used for the business calendar.
- Clean Freaks bookings and calendar items are published to the selected Google calendar.
- Changes to linked Google events are reflected back in Clean Freaks.
- New Google events are imported as business events in the Clean Freaks calendar.
- Deleting a linked Google event cancels a linked booking (preserving its booking record) or removes an imported/business calendar item.
- The admin calendar panel provides connect, manual sync, status and disconnect controls.

## 1. Database migration
Run `supabase/google-calendar-sync-migration.sql` in the Supabase SQL Editor.

## 2. Supabase secrets
Set these secrets in Supabase → Project Settings → Edge Functions → Secrets:

- `GOOGLE_CLIENT_ID` — OAuth web client ID
- `GOOGLE_CLIENT_SECRET` — OAuth web client secret
- `GOOGLE_REDIRECT_URI` — `https://lignyanngftghbohqibf.supabase.co/functions/v1/google-calendar-callback`
- `GOOGLE_TOKEN_ENCRYPTION_KEY` — Base64-encoded 32-byte key
- `SITE_URL` — `https://clean-freaks.co.za`

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase's Edge Function runtime. Never add the service-role key or Google client secret to `config.js` or GitHub.

To generate a fresh encryption key in Windows PowerShell:

```powershell
$key = [byte[]]::new(32)
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$rng.Dispose()
[Convert]::ToBase64String($key)
```

## 3. Deploy Edge Functions
From the `CleanFreaks-main` project folder, with Supabase CLI already logged in and linked:

```powershell
supabase functions deploy google-calendar-connect
supabase functions deploy google-calendar-callback --no-verify-jwt
supabase functions deploy google-calendar-sync
```

The included `supabase/config.toml` disables JWT verification only for the OAuth callback. The callback validates a one-time, expiring OAuth state stored server-side.

## 4. Google Cloud settings
- Enable Google Calendar API.
- OAuth client type: Web application.
- Authorised redirect URI must exactly match `GOOGLE_REDIRECT_URI` above.
- Scopes requested: `openid`, `email`, `calendar.events`, and `calendar.calendarlist.readonly`.
- While OAuth consent screen is in Testing, refresh tokens for this Calendar scope can expire after seven days. Before relying on this in production, move the OAuth app to In production and complete any Google verification/consent requirements Google presents.

## 5. Connect
Sign in to the Clean Freaks admin dashboard, open Calendar, and select Connect Google Calendar. Sign in as `bookings@clean-freaks.co.za` and approve access. Then select Sync now for the initial sync.

## Sync cadence and limitations
The dashboard performs a sync on demand and polls every two minutes while an administrator is signed in and the dashboard remains open. This first implementation is not a continuously running server-side worker, so it does not guarantee immediate sync while all admin browsers are closed. Use Sync now when needed. For unattended sync, configure a scheduled Supabase invocation after the initial connection is tested.

Clean Freaks booking records remain authoritative for customer identity, service, pricing and invoice data. Google edits to linked bookings update appointment date/time; they do not overwrite customer or invoice fields. Google-origin events are imported as business events, not customer bookings.

## Important operational notes
- Test with a non-critical calendar event before relying on this for live appointments.
- Disconnecting removes the stored connection/token but deliberately leaves existing Google events untouched.
- If a Google event linked to a Clean Freaks booking is deleted, the booking is marked cancelled rather than physically deleted.
- The integration requires the existing `calendar_items` migration and the bookings table already used by the dashboard.
