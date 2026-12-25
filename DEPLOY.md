# Launching BachelorNest

Everything runs on **one Linux server with Docker**: MariaDB, the API, the web app, and Caddy
(automatic HTTPS). The same images also work on other hosts. See "Other hosting options" at the end.

```
https://bachelornest.com ──► Caddy ──┬─ /api/*, /uploads/* ──► api (Express, :4000) ──► db (MariaDB)
                                     └─ everything else ─────► web (Next.js, :3000) ──► api (internal)
```

## 1. Before you start

| You need | Notes |
|---|---|
| A server | Ubuntu 24.04, **2 GB RAM** minimum (Next.js builds need it), 2 vCPU, 40 GB disk. Hetzner / DigitalOcean / Vultr Singapore ≈ $6–12/month. |
| A domain | e.g. `bachelornest.com` (Namecheap/Cloudflare) or `.com.bd` (BTCL). Add DNS **A records** for `@` and `www` → the server's IP. |
| BulkSMSBD account | API key + approved **sender ID**. In their panel, **whitelist the server's IP** or every SMS fails (code 1032). Top up balance. |
| Google Analytics 4 | Create a property → Web stream → copy the measurement ID `G-…`. |
| Sentry (optional) | Free plan → new Node.js project → copy the DSN. |

## 2. Server setup (once)

```bash
# as root on the new server
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh
adduser deploy && usermod -aG docker deploy
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
```

Copy the project to `/opt/bachelornest` (git clone, or `scp`/`rsync` from your PC).

## 3. Configure

```bash
cd /opt/bachelornest/deploy
cp .env.example .env
openssl rand -hex 32   # run once for each secret: DB passwords, JWT secrets, INTERNAL_API_KEY
nano .env
```

The API **refuses to start** with unsafe production settings, and the error message says exactly what to fix. It checks for:
example secrets, the same secret used twice, `http://` URLs, the MySQL root user, a missing SMS setup, and a missing `INTERNAL_API_KEY`.

## 4. First start

```bash
docker compose build                      # 5–10 min the first time
docker compose up -d db
docker compose run --rm migrate           # creates tables + seeds areas, amenities, landmarks
docker compose up -d
docker compose ps                         # all "healthy"/"running"
curl https://bachelornest.com/api/health  # {"status":"ok","db":"up"}
```

Make yourself admin. Log in on the site once first, then run:

```bash
docker compose run --rm tools npm run make-admin -- 01XXXXXXXXX
```

Create the super admin (password login at `/super-admin/login`; the password is printed once — store it in a password manager):

```bash
docker compose run --rm tools npm run make-super-admin -- 01XXXXXXXXX
```

Then sign in at `/super-admin`, add your **bKash/Nagad number** under *Prices & payment numbers* (nobody can pay
until you do), and choose paid or free mode. Payments are manual: check each Transaction ID in your bKash/Nagad
app, then approve it in **Admin → Payments**.

## 5. Updating after code changes

```bash
cd /opt/bachelornest && git pull        # or rsync the new code
cd deploy
docker compose build
docker compose run --rm migrate         # only applies new migrations; seed is safe to re-run
docker compose up -d
```

Changing `GA_ID` or the domain requires `docker compose build web`, because those values are built into the site.

## 6. Backups (do this on day one)

```bash
chmod +x backup.sh
./backup.sh                              # test it
crontab -e                               # add the nightly line from the top of backup.sh
```

Backups land in `deploy/backups/` (database + photos, kept 14 days). **Also copy them off the server**
(e.g. `rclone` to Google Drive or Backblaze B2). Restore commands are at the bottom of `backup.sh`.

## 7. Useful commands

```bash
docker compose logs -f api              # API logs (SMS errors show the BulkSMSBD reason)
docker compose logs -f caddy            # HTTPS / certificate issues
docker compose restart api
docker compose exec db mariadb -u root -p bachelornest
```

## 8. Launch checklist

**Technical**
- [ ] `https://` works and `www.` redirects to the main domain
- [ ] Log in with a real phone: the SMS arrives within ~10 seconds
- [ ] Post an ad with photos → approve it in `/admin` → it shows on the home page
- [ ] Send an inquiry from a second phone → it shows in the owner's inbox
- [ ] Cookie notice shows → Accept → GA4 **Realtime** report shows you
- [ ] Sentry: check that the project receives events (optional)
- [ ] `./backup.sh` ran, and a copy exists off the server
- [ ] Uptime monitor (UptimeRobot, free) on `https://YOUR_DOMAIN/api/health`

**SEO**
- [ ] Google Search Console → add the domain → submit `https://YOUR_DOMAIN/sitemap.xml`
- [ ] Check `https://YOUR_DOMAIN/robots.txt`
- [ ] Share a listing link on Facebook/WhatsApp and check the preview card

**Content and trust**
- [ ] **50–100 real ads before announcing.** As admin, use *Post an ad → "Admin: post for a landlord"*.
      The ad goes live immediately under the landlord's phone number (tenants call them directly), and the
      landlord can later log in with that number to edit it. Only post with the landlord's permission.
- [ ] Have a lawyer review `/terms` and `/privacy` (they are drafts)
- [ ] Put a real contact (email / Facebook page) on `/about`

**Promotion**
- [ ] Facebook page + post in bachelor / to-let / university groups (follow each group's rules)
- [ ] Link the `/near/<university>` pages in student groups. They are made for this.
- [ ] Ask early landlords to share their ad link

## Other hosting options

- **Web on Vercel + API on Railway/Render:**
  - Deploy `apps/api/Dockerfile` (target `runtime`) and use a managed MySQL.
  - Photos are on Cloudinary (see CLOUDINARY_SETUP.md), so the API container needs no persistent photo storage.
  - Put the web and API on subdomains of one domain (`bachelornest.com` + `api.bachelornest.com`) and set `COOKIE_DOMAIN=.bachelornest.com`.
  - Set `INTERNAL_API_KEY` on both.
- **Shared cPanel hosting** isn't a good fit: it needs long-running Node processes and image processing (sharp).
