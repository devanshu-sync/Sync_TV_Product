# Sync TV Product — Indonesia

Static SyncMedia website showing Indonesian TV ad data from an AdWatch dashboard export.

- `SyncMedia-website4/index.html`: home page = Leaderboards (video carousel, filters, ad table)
- `SyncMedia-website4/about.html`: About
- `SyncMedia-website4/contact.html`: Contact us; the form is emailed by `api/contact.js` (needs a mail server, see `.env.example`)
- `SyncMedia-website4/top-ads.html`: redirect to `index.html`, so old Leaderboards links keep working
- `SyncMedia-website4/brand.html?b=<brand>`: brand analytics preview, opened from a row of the table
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

## Deploy with Docker

Any Linux server with Docker. The image holds the site and `api/`; mail settings stay in `.env` on the server.

```bash
cp .env.example .env        # fill in the mail server for the contact form
docker compose up -d --build
docker compose ps           # STATUS should read "healthy"
```

The site is then on `127.0.0.1:8765`, reachable only from the server itself. To put it on a domain with
HTTPS, install [`deploy/nginx.conf`](deploy/nginx.conf) following the steps at the top of that file.
If nginx runs on another machine, set `PUBLISH_PORT=<private IP>:8765` in `.env` and allow only that machine
in the firewall or security group.

Update: `git pull && docker compose up -d --build`. Logs: `docker compose logs -f site`.

## Brand analytics

`brand.html` shows a blurred demo dashboard behind a popup that says to contact us. Its charts are random demo
numbers, new on each visit (`js/analytics-preview.js`). There is no login. The ad data file itself is public.
