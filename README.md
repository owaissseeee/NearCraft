# NearCraft

**Hyper-local neighborhood skill & hobbyist marketplace** — discover piano teachers, bicycle mechanics, home bakers, portrait photographers, tailors, laptop technicians, and academic tutors within walking distance, with transparent local rate benchmarks and direct negotiation.

> Built for our DTL project.

---

## Key Capabilities & QFD Metrics (`M1`–`M7`)

| Metric | Feature | Implementation |
| --- | --- | --- |
| **M1 — Radius Precision** | Adjustable `0.5 km` – `25 km` search radius | Real Haversine distance calculation in `/api/listings/search` + live neighborhood auto-detection (`/api/geo/detect`, `/api/geo/reverse`, `/api/geo/search`) |
| **M2 — Search Latency** | Live search speed & match telemetry | Indexed Prisma queries returning live match counts and server execution timing (`ms`) |
| **M3 — Direct Chat & Quotes** | Real-time thread polling & inline offers | Persistent SQL/Postgres threads with read receipts (`readAt`) and interactive `QUOTE_CARD` offers (`Accept & Book` / `Decline`) |
| **M4 — Post-Gig Reviews** | Multi-dimensional verified feedback | Completed bookings unlock a 30-second review modal (Overall, Punctuality, Value) that dynamically recalculates freelancer ratings |
| **M5 — Fast Onboarding** | 3-step skill publishing wizard | Guided category, neighborhood, and pricing setup with instant `/api/onboarding/publish` persistence |
| **M6 — New-Seller Visibility** | Fair Discovery slot reservation | Ranking engine reserves ~20% of top search slots for verified low-review/new hobbyists (`Rising Local Talent`) |
| **M7 — Transparent Pricing** | Local rate estimator & benchmarks | Category benchmarks (`localMin`, `localMedian`, `localMax`, `proAgencyAvg`) displayed on cards, profiles, and `/pricing-guide` |
| **Recurring Bookings** | One-time & repeating schedules | Supports `ONE_TIME`, `WEEKLY`, `BIWEEKLY`, and `MONTHLY` bookings with 1-click rebooking |

---

## Tech Stack

- **Framework:** Next.js `15.5.31` (App Router, React `19.1`, TypeScript `5.8`)
- **Styling & Motion:** Tailwind CSS `v4`, `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono`, GSAP (`@gsap/react` + `ScrollTrigger`), Framer Motion
- **Database & ORM:** PostgreSQL on **Neon** (`DATABASE_URL` pooled + `DATABASE_URL_UNPOOLED` direct) via **Prisma `6.19`**
- **Auth & Validation:** Stateless HTTP-only JWT sessions (`jose`), `bcryptjs` password hashing, `zod` schema validation
- **Icons:** `lucide-react`

---

## Pages & Routes

| Route | Purpose |
| --- | --- |
| `/` | Editorial hero, search console, 13-category filter bar, M1 radius slider, and spotlight freelancer directory |
| `/listings/[id]` | Full freelancer profile, hobby/skill breakdown, M7 local benchmark comparison, reviews, and booking/chat triggers |
| `/pricing-guide` | Interactive M7 Budget Estimator (hours/sessions slider, recurring 10% savings toggle, full category benchmark table) |
| `/requests` | Neighborhood Requests Board where clients post local needs and hobbyists respond with `"Offer to Help"` |
| `/messages` | Split-pane messaging inbox with 1.5s thread polling, read receipts, and structured Quote Card negotiation |
| `/bookings` | Manage `Upcoming`, `Recurring Series`, `Completed`, and `Cancelled` sessions, 1-click rebooking, and M4 review submission |
| `/onboarding` | 3-step skill creation flow (`Skill & Category` → `Neighborhood & Reach` → `Pricing & Publish`) |
| `/dashboard` | Freelancer & hobbyist workspace showing active bookings, unread messages, M6 New-Seller Boost status, and service management |

---

## API Reference

### Authentication & Demo Roles
- `POST /api/auth/register` — Create an account (supports GPS/detected neighborhood & custom coordinates)
- `POST /api/auth/login` — Sign in with email & password
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Fetch current user, unread message count, and pending review count
- `POST /api/auth/demo-switch` — Instant switch between seeded `CLIENT`, `FREELANCER`, and `NEW_HOBBYIST` roles

### Discovery, Geolocation & Estimator
- `GET /api/listings/search` — Filter by query, category, coordinates, `radiusKm`, `maxPrice`, `meetsInPerson`, `supportsRecurring`, `newTalentOnly`, and `sort`
- `GET /api/listings` / `POST /api/listings` — List active services or create a new listing
- `GET /api/listings/[id]` / `PATCH /api/listings/[id]` — Fetch or update a listing
- `GET /api/geo/detect` — IP-based approximate location detection fallback
- `GET /api/geo/reverse` — Reverse-geocode GPS coordinates to neighborhood/locality
- `GET /api/geo/search` — Search neighborhoods & localities
- `GET /api/pricing/estimate` — Calculate category rate estimates & agency savings

### Requests, Messaging, Bookings & Reviews
- `GET /api/requests` / `POST /api/requests` — Fetch nearby open requests or publish a new request
- `GET /api/conversations` / `POST /api/conversations` — List user threads or start/open a thread
- `GET /api/conversations/[id]/messages` / `POST /api/conversations/[id]/messages` — Fetch messages (marking incoming as read) or send text / `QUOTE_CARD`
- `PATCH /api/messages/[id]/quote` — Accept (`ACCEPT`) or decline (`DECLINE`) a Quote Card; accepting automatically creates a confirmed booking
- `GET /api/bookings` / `POST /api/bookings` — List user bookings or submit a booking request
- `PATCH /api/bookings/[id]/status` — Update booking status (`CONFIRMED`, `COMPLETED`, `CANCELLED`)
- `POST /api/bookings/[id]/rebook` — Rebook a completed session
- `POST /api/reviews` — Submit M4 review and dynamically update freelancer `avgRating` & `reviewCount`
- `POST /api/onboarding/publish` — Publish freelancer profile and initial listing
- `GET /api/dashboard` — Fetch freelancer dashboard metrics and recent activity

---

## Database Schema (`prisma/schema.prisma`)

Managed with Prisma ORM against Neon PostgreSQL (`8` core models):

- `User` — Accounts (`CLIENT`, `FREELANCER`, `BOTH`) with neighborhood and `latitude`/`longitude`
- `FreelancerProfile` — Headline, bio, `isNewSeller`, `completedGigs`, `avgRating`, `reviewCount`, `responseTimeMins`, `serviceRadiusKm`
- `ServiceListing` — Title, category, pricing (`HOURLY`, `PER_SESSION`, `FIXED`), `basePrice`, `supportsRecurring`, tags
- `PricingBenchmark` — Category-level `localMinPrice`, `localMedianPrice`, `localMaxPrice`, and `proAgencyAvgPrice`
- `Conversation` & `Message` — Client/freelancer threads supporting `TEXT`, `QUOTE_CARD`, and `SYSTEM` messages with read receipts
- `Booking` — Scheduled sessions (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), recurrence rules, and payment preference
- `Review` — Verified post-gig ratings (`rating`, `punctualityRating`, `valueRating`, `comment`)
- `LocalRequest` — Client-posted local skill requests scoped by radius and max budget

### Seed Data (`prisma/seed.ts`)
- **13 Categories:** `Music & Lessons`, `Tutoring`, `Home & Repair`, `Creative & Design`, `Tech & Side Projects`, `Fitness & Wellness`, `Handmade & Crafts`, `Photography & Video`, `Home Cooking & Baking`, `Tailoring & Alterations`, `Pet Care & Walking`, `Event & Local Help`, and `Other` (custom input supported).
- **18 Neighborhood Presets:** Centered around South & South-East Delhi (`Jamia Nagar`, `Okhla Vihar`, `Batla House`, `Zakir Nagar`, `Abul Fazal Enclave`, `Shaheen Bagh`, `Sukhdev Vihar`, `New Friends Colony`, `Jasola Vihar`, `Sarita Vihar`, `Kalindi Kunj`, `Govindpuri`, `Kalkaji`, `Nehru Place`, `Lajpat Nagar`, `Greater Kailash`, `Nizamuddin`, `Hauz Khas`), plus live GPS/reverse-geocoded custom areas.
- **Seeded Demo Accounts** *(available via the navbar **Demo Role** switcher)*:
  - **Client Demo:** `client@demo.com` (Aarav Mehta)
  - **Top Freelancer:** `freelancer@demo.com` (Arjun Nair)
  - **New Hobbyist (M6 Boost):** `newhobbyist@demo.com` (Meera Rao)

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Neon PostgreSQL credentials:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://USER:PASSWORD@HOST.REGION.aws.neon.tech/neondb?sslmode=require"
JWT_SECRET="replace-with-a-long-random-secret"
```

### 3. Push Schema & Seed Database
```bash
npx prisma db push
npx prisma db seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Useful Scripts
| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Generate Prisma Client and create production Next.js build |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run Next.js ESLint checks |
| `npm run db:push` | Sync `prisma/schema.prisma` to PostgreSQL |
| `npm run db:seed` | Reset and seed sample Delhi listings, benchmarks, chats, and bookings |

---

## Deploying to Vercel

1. Push your repository to GitHub (`main` branch).
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add the following **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL`
   - `DATABASE_URL_UNPOOLED`
   - `JWT_SECRET`
4. Click **Deploy**. The build command (`prisma generate && next build`) and `postinstall` (`prisma generate`) are already configured in `package.json`.

---

## Project Structure

```text
├── prisma/
│   ├── schema.prisma          # PostgreSQL data models & indexes
│   └── seed.ts                # South Delhi demo data, benchmarks, chats & bookings
├── public/
│   └── hobbies/               # Category backdrop imagery for listing cards
├── src/
│   ├── app/
│   │   ├── api/               # REST route handlers (auth, listings, geo, chat, bookings, reviews)
│   │   ├── bookings/          # Booking management & M4 review flow
│   │   ├── dashboard/         # Freelancer/hobbyist stats & service manager
│   │   ├── listings/[id]/     # Service detail & booking request modal
│   │   ├── messages/          # Real-time polled chat & M3 quote negotiation
│   │   ├── onboarding/        # M5 3-step skill creation wizard
│   │   ├── pricing-guide/     # M7 interactive rate estimator
│   │   ├── requests/          # Local requests board
│   │   ├── globals.css        # Theme variables, spotlight hover, range sliders & motion curves
│   │   ├── layout.tsx         # Root layout, fonts, providers & PageTransition
│   │   └── page.tsx           # Hero & live hyperlocal marketplace directory
│   ├── components/            # Navbar, HeroEditorial, AppSelect, LocationModal, AuthModal, etc.
│   └── lib/                   # Prisma client, JWT auth, Haversine geo utils, categories & presets
├── .env.example
├── neon.ts
├── next.config.ts
└── package.json
```
