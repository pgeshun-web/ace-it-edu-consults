# Google Meet integration

## Current integration
Teachers paste a Google Meet URL into the schedule form. The app validates the `https://meet.google.com/` prefix at database level and publishes the link to authenticated users.

## Automatic Meet creation (next integration)
For automatic creation, implement Google OAuth on the server:
1. Create a Google Cloud project.
2. Enable Google Calendar API.
3. Configure OAuth consent screen and authorized redirect URI.
4. Request the minimum Calendar event scope needed.
5. Store refresh tokens encrypted server-side; never in browser local storage.
6. Create a Calendar event with `conferenceDataVersion=1` and `conferenceData.createRequest`.
7. Persist the returned Meet `hangoutLink` and event ID in the live session.
8. Add disconnect/revoke-token support and handle expired/revoked consent.

Do not claim a meeting has been created until Google returns the conference link.
