# Sync TV Product — Indonesia

Static SyncMedia website showing Indonesian TV ad data from an AdWatch dashboard export.

- `SyncMedia-website4/index.html`: home page = Leaderboards (video carousel, filters, ad table)
- `SyncMedia-website4/about.html`: About
- `SyncMedia-website4/contact.html`: Contact us; the form is emailed by `api/contact.js` (needs a mail server, see `.env.example`)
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

Then open http://localhost:8765/. This serves the site and runs the `api/`
functions the way Vercel does.

## Brand analytics

`brand.html` is a preview: `js/lock.js` blurs it behind a popup that leads to Contact us. There is no login;
the lock is on the page only, the ad data file itself is public.
