# Sync TV Product — Indonesia

Static SyncMedia website showing Indonesian TV ad data from an AdWatch dashboard export.

- `SyncMedia-website4/index.html`: home page = Leaderboards (video carousel, filters, ad table)
- `SyncMedia-website4/about.html`: About
- `SyncMedia-website4/contact.html`: Contact us; the form is emailed by `api/contact.js` (needs a mail server, see `.env.auth.example`)
- `SyncMedia-website4/top-ads.html`: redirect to `index.html`, so old Leaderboards links keep working
- `SyncMedia-website4/brand.html?b=<brand>`: brand analytics (overall cards, daily TV spots, creatives). Opened by picking a brand in the header search (`js/brand-search.js`)
- `SyncMedia-website4/data/leaderboard.js`: static data generated from the export
- `dashboard-export/`: raw export (JSON/CSV) the data file is built from

## Update the data

Drop a new export into `dashboard-export/`, copy its `videos/` into `SyncMedia-website4/videos/`, then run:

```bash
python3 SyncMedia-website4/scripts/build_data.py
```

Then make the still images (posters) the page shows while videos load (needs ffmpeg):

```bash
sh SyncMedia-website4/scripts/make_posters.sh
```

## Preview locally

```bash
npm install
node scripts/dev-server.js
```

Then open http://localhost:8765/. This serves the site and runs the `api/` sign-in
functions the way Vercel does (a plain `python3 -m http.server` can't run them, so search stays locked).

## Sign-in (Google SSO)

Search and brand analytics need a login. Everyone else sees "Log in to access search".

- `SyncMedia-website4/login.html`: the login page ("Welcome to SyncMedia, please log in to continue" + Continue with Google,
  illustration on the side). Enter in search goes here (the header has no login button). Picking a brand opens its page,
  blurred behind a lock popup (orange "Continue" button) until the visitor signs in
- `SyncMedia-website4/js/auth.js`: header account menu, search lock, brand-page lock
- `api/auth/{session,google,logout,dev-login}.js`: Vercel functions; the session is a signed
  httpOnly cookie (7 days), no database. Ported from the `google-auth-bundle` Next.js code.

Setup, in Vercel → Project → Settings → Environment Variables (see `.env.auth.example`):

1. `GOOGLE_CLIENT_ID`: Google Cloud Console → Credentials → OAuth client ID (Web application).
   Add the site's URL (and `http://localhost:8765` for local testing) under *Authorized JavaScript origins*.
2. `AUTH_SECRET`: `openssl rand -base64 32`. Required on Vercel; sign-in fails without it.
3. Optional `AUTH_ALLOWED_DOMAINS=syncmedia.io` to allow only company accounts.

Locally, without a client ID, the login page offers "Continue in dev mode". That bypass is
refused on every Vercel deployment. The lock is on the pages; the ad data file itself is still public.
