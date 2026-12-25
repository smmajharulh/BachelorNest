# Google sign-in with Firebase

BachelorNest signs people in with **Continue with Google** through Firebase Authentication.
New users add their name and mobile number once (landlords and tenants contact each other on it).
The super admin keeps the separate password login at `/super-admin/login`.

Until the keys below are filled in, the site falls back to the old phone-code login so development keeps working.

## 1. Create the Firebase project (about 5 minutes, free)

1. Go to <https://console.firebase.google.com> and sign in with the Google account that should own the project.
2. **Create a project** → name it `BachelorNest` → Google Analytics for Firebase can be turned **off** (the site already uses GA4).
3. In the project: **Build → Authentication → Get started**.
4. **Sign-in method** tab → **Google** → **Enable** → choose a *project support email* → **Save**.
5. **Settings** tab → **Authorized domains**: `localhost` is already there. Add your real domain
   (e.g. `bachelornest.com`) before going live.

## 2. Register the website

1. Project overview (⚙ gear) → **Project settings** → *Your apps* → click the **web** icon `</>`.
2. App nickname `bachelornest-web` → **Register app** (no Firebase Hosting needed).
3. Firebase shows a `firebaseConfig` with `apiKey`, `authDomain`, `projectId`, `appId`. Keep this page open.

These values are public by design (they're in every visitor's browser); they are not secrets.

## 3. Paste the values

**`apps/web/.env.local`** (website):

```
NEXT_PUBLIC_FIREBASE_API_KEY=<apiKey>
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<authDomain>      # e.g. bachelornest-12345.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<projectId>        # e.g. bachelornest-12345
NEXT_PUBLIC_FIREBASE_APP_ID=<appId>
```

**`apps/api/.env`** (API):

```
FIREBASE_PROJECT_ID=<projectId>
```

That's all the API needs — it checks each sign-in against Google's public keys, so there is no service-account
key to download or protect. Setting it also turns the phone-code login off (set `OTP_LOGIN_ENABLED=true` to keep both).

Restart `npm run dev` (Next.js reads `NEXT_PUBLIC_*` values only at start), open <http://localhost:3000/login>
and click **Continue with Google**.

For the server, put the same four values in `deploy/.env` (`FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`,
`FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`) and rebuild the web image — they are baked in at build time.

## Existing accounts

Accounts made before Google sign-in (or ones an admin created for a landlord) have no Google account yet.
In **Super admin → Users & admins**, click **Set** in the *Google email* column and enter the Gmail address
that person uses. Their first Google sign-in with that address links to the existing account — ads, payments
and contact pass included. Until then, a new Google sign-up with the same mobile number is refused, so nobody
can take over an account by typing someone else's number.

Make your own admin account linkable this way too, then sign in with Google and it opens your admin account.
