# RAMAYANA Voice Backend

Node.js/Express API for Firebase Authentication + Firestore. Audio recordings and ZIP exports remain on actor devices; this backend does not store audio.

## Render settings

- Runtime: Node
- Root Directory: `backend` (if this folder is inside the main app repository)
- Build Command: `npm install`
- Start Command: `npm start`
- Instance: Free

If this repository itself contains these files at its root, leave Root Directory blank instead.

## Render environment variables

Set these in Render → Service → Environment:

- `FIREBASE_PROJECT_ID` = `ramayana-the-legacy`
- `FIREBASE_CLIENT_EMAIL` = `client_email` from the Firebase service-account JSON
- `FIREBASE_PRIVATE_KEY` = `private_key` from that JSON (paste the complete value; if using literal `\n`, the server normalizes it)
- `ADMIN_BOOTSTRAP_UID` = UID of the Firebase account that will become the first admin
- `NODE_ENV` = `production`

Never commit the service-account JSON or expose the private key in GitHub, the app, or chat.

## First admin setup

1. Create the intended admin user in Firebase Authentication (Email/Password).
2. Copy that user's UID into `ADMIN_BOOTSTRAP_UID` on Render.
3. Deploy/redeploy the service.
4. Sign in to the app as that user and obtain a fresh Firebase ID token.
5. Send `POST https://YOUR-RENDER-SERVICE/v1/admin/bootstrap` with header:
   `Authorization: Bearer FIREBASE_ID_TOKEN`
   and JSON body `{}`.
6. On success, sign out and sign in again so the client receives the refreshed admin claim.

The bootstrap endpoint only accepts the UID configured in `ADMIN_BOOTSTRAP_UID`. After successful bootstrap, remove `ADMIN_BOOTSTRAP_UID` from Render and redeploy. The admin claim remains on the account.

## API

- `GET /health` — health check
- `POST /v1/admin/bootstrap` — one-time first-admin claim setup
- `POST /v1/admin/actors` — admin-only actor account creation; JSON: `{ "email": "...", "password": "...", "displayName": "..." }`
- `GET /v1/me` — authenticated account and role status

All protected routes require `Authorization: Bearer <Firebase ID token>`.

## Important

The existing Firestore rules must be reviewed before production. In particular, actor self-registration and user profile creation should be designed deliberately. This starter backend is not a complete production app backend yet: assignment management, rate limiting, audit logging, account disable/re-enable workflows, automated tests, and deployment verification remain to be implemented and tested.
