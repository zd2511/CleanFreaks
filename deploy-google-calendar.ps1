$ErrorActionPreference = 'Stop'
Write-Host 'Deploying Clean Freaks Google Calendar Edge Functions...' -ForegroundColor Cyan
supabase functions deploy google-calendar-connect
if ($LASTEXITCODE -ne 0) { throw 'google-calendar-connect deployment failed.' }
supabase functions deploy google-calendar-callback --no-verify-jwt
if ($LASTEXITCODE -ne 0) { throw 'google-calendar-callback deployment failed.' }
supabase functions deploy google-calendar-sync
if ($LASTEXITCODE -ne 0) { throw 'google-calendar-sync deployment failed.' }
Write-Host 'All three Google Calendar functions deployed.' -ForegroundColor Green
