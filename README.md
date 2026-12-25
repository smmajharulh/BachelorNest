# BachelorNest

Dhaka-focused seat / room / flat rental platform for bachelors (students & job holders).

## Stack
- **apps/web** — Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- **apps/api** — Express 5 + TypeScript + Prisma 7 (MySQL / MariaDB)
- **packages/shared** — Zod schemas, enums, Dhaka areas/amenities/landmarks shared by both apps

## First-time setup
1. Start **MySQL** from the XAMPP Control Panel.
2. Create the database:
   ```powershell
   C:\Xampp1\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS bachelornest CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```
3. Env files (already copied from the examples — edit if your MySQL has a password):
   - `apps/api/.env` ← `apps/api/.env.example`
   - `apps/web/.env.local` ← `apps/web/.env.example`
4. Install, migrate, seed:
   ```powershell
   npm install
   npm run db:migrate -- --name init
   npm run db:seed
   ```
5. Run both apps: `npm run dev`
   - Web: http://localhost:3000
   - API: http://localhost:4000/api/health

## Useful scripts
| Command | What it does |
|---|---|
| `npm run dev` | Build shared, run API + web together |
| `npm run build` | Production build of everything |
| `npm run typecheck` | Type-check all workspaces |
| `npm run db:migrate -- --name <x>` | Create + apply a migration after editing `schema.prisma` |
| `npm run db:seed` | Upsert Dhaka areas, amenities, landmarks |
| `npm run db:studio` | Browse the DB in Prisma Studio |

## Logging in during development
- `SMS_PROVIDER=console` (default) means no real SMS is sent. The OTP appears on the login page
  ("Development mode: your code is …") and in the API terminal.
- Make yourself an admin (log in once first):
  ```powershell
  npm run make-admin -w @bachelornest/api -- 01XXXXXXXXX
  ```
  Then log out and back in. The **Admin** link appears in your user menu (`/admin`).
- Login is **Continue with Google** (Firebase) — set it up with [FIREBASE_SETUP.md](FIREBASE_SETUP.md).
  Until then, development falls back to the phone-code login below.
- Photos are stored on **Cloudinary**; the database keeps only the links — set it up with [CLOUDINARY_SETUP.md](CLOUDINARY_SETUP.md).
- Super admin (controls fees, prices, bKash/Nagad numbers and all admins) signs in with a password at
  `/super-admin/login`. Create or reset it with
  `npm run make-super-admin -w @bachelornest/api -- 01XXXXXXXXX` (prints a new password).
- Premium: landlords pay per ad (default ৳500 per 30 days, reposts too); tenants buy a contact pass
  (default ৳40 for 7 days) to see phone numbers and addresses. Payment is bKash/Nagad Send Money + Transaction ID,
  approved by staff in **Admin → Payments**. The super admin can switch the whole site to free mode.
- Uploaded photos are saved to `apps/api/uploads/` (git-ignored) and served at `http://localhost:4000/uploads/...`.

## API conventions
- Every response: `{ success: true, data, meta? }` or `{ success: false, error: { message, code, details } }`
- New features go in `apps/api/src/modules/<name>/` as `*.routes.ts → *.controller.ts → *.service.ts`
- Validate input with `validate({ body | query | params })` using schemas from `@bachelornest/shared`
- Throw `ApiError.notFound()` etc. — Express 5 forwards async errors to the error handler

## Roadmap
- [x] Phase 0 — monorepo, API skeleton, DB schema, seed data, home page
- [x] Phase 1 — phone OTP auth, listings CRUD + images, search, favorites, landlord dashboard, admin moderation
- [x] Phase 2 — SEO area pages (`/rent/[area]`, `/rent/[area]/[type]`, `/near/[landmark]`, sitemap, robots), Bangla UI (language toggle in the navbar, `bn_lang` cookie), inquiries inbox (`/dashboard/inquiries`), reports (`/admin/reports`; 3 open reports auto-hide an ad), about/safety/terms/privacy pages
  - Still to do: Bangla for dashboard/admin screens, SMS alert to the owner on a new inquiry, lawyer review of terms/privacy
- [x] Phase 3 — launch readiness: production env checks, BulkSMSBD sender, Sentry (API), GA4 with cookie consent, admin "post for a landlord" for seeding, Docker + Caddy deploy, backups — see [DEPLOY.md](DEPLOY.md)
  - Still to do (your side): choose hosting + domain, BulkSMSBD account, GA4 property, seed 50–100 real ads, Search Console, promotion
- [ ] Phase 4 — premium (featured ads, bKash/SSLCommerz)
