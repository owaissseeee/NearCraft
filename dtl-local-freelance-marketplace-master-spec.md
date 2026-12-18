# MASTER BUILD SPECIFICATION: Hyper-Local Hobbyist & Freelancer Marketplace

> **ONE-PROMPT EXECUTION DIRECTIVE FOR ANTIGRAVITY** Build a complete, production-ready, fully connected full-stack web application based on this specification. Every button, form, filter, chat message, booking, and review MUST be wired to a real backend and database with realistic pre-seeded demo data so the site works live immediately upon launch.

---

## 0. DESIGN & AESTHETIC DELEGATION RULE

* **Visual Design:** Defer **all** visual aesthetics, color palettes, typography, spacing, animations, and micro-interactions to the **attached Website Design Skill** in `.agents/skills/`.
* **Functional Fidelity:** Do **NOT** omit, simplify, or mock any functional element, button, modal, API route, or database model defined below. Every UI control must trigger real backend state changes.

---

## 1. PROJECT CONTEXT & QFD DESIGN METRICS (FROM DTL REPORT)

**Mission:** A hyper-local freelancing marketplace connecting neighborhood clients with local, non-established individuals and hobbyists (e.g., piano teachers, math tutors, local photographers, bike mechanics, home bakers, indie coders) who need physical proximity or affordable rates.

Every core feature in this app directly satisfies a ranked QFD Design Metric:

| Metric ID | Design Metric | Target | Implemented Feature |
| :--- | :--- | :--- | :--- |
| **M1** | Location Search Radius Precision | Adjustable km steps (1, 2, 5, 10, 25 km) | Haversine geospatial radius filter + neighborhood/pin selector |
| **M2** | Search Query to Results Latency | Minimize (ms) | Indexed API search with debounced live filtering & latency badge |
| **M3** | In-App Message Delivery & Read-Receipt Latency | Minimize (s) | Real-time in-app chat, typing/read receipts, & interactive Quote Cards |
| **M4** | Post-Gig Review Conversion Rate | Maximize (%) | Frictionless 1-click post-completion review modal & automated prompt banner |
| **M5** | Freelancer Onboarding Time-to-Publish | Minimize (< 3 mins) | 3-step ultra-low-friction Hobbyist Onboarding Wizard |
| **M6** | **New-Seller Impression Share (QFD Priority #1)** | **15%–25% of Top 10** | **"Rising Local Talent" Boost Algorithm** reserving 2 of every 10 top slots for new/low-review hobbyists |
| **M7** | Pricing Guide Accuracy / Coverage | Maximize (%) | Pre-chat **Local Price Estimator** showing neighborhood rate benchmarks per category |
| **Extra** | Easy Recurring Booking | High convenience | One-click Weekly / Bi-Weekly / Monthly recurring session scheduler |

---

## 2. RECOMMENDED FULL-STACK TECH STACK (ZERO-FRICTION LIVE SETUP)

* **Framework:** Next.js 15+ (App Router) with TypeScript
* **Styling:** Tailwind CSS (styled according to the attached Website Design Skill)
* **Database:** Prisma ORM + **SQLite** (`file:./dev.db`) for instant zero-config local/live execution (schema designed to be 100% PostgreSQL-compatible for cloud deployment)
* **Authentication:** Custom JWT / HTTP-only cookie auth (`bcryptjs` + `jose`) + **Quick Demo Role Switcher** (1-click switch between *Demo Client*, *Demo Established Freelancer*, and *Demo New Hobbyist* for live DTL presentation testing)
* **Real-Time Messaging:** Server-Sent Events (SSE) or fast-polling (1.5s) / WebSocket endpoint with instant optimistic UI updates and read-receipt timestamps
* **Geolocation:** Browser Geolocation API + preset neighborhood coordinates + Haversine distance calculation on the backend
* **Validation:** Zod for all API request payloads

---

## 3. DATABASE SCHEMA (`prisma/schema.prisma`)

Implement the following relational models:

1. **`User`**

   * `id` (String, CUID, PK)
   * `name` (String)
   * `email` (String, Unique)
   * `passwordHash` (String)
   * `role` (Enum: `CLIENT`, `FREELANCER`, `BOTH`)
   * `avatarUrl` (String, optional)
   * `neighborhood` (String)
   * `latitude` (Float)
   * `longitude` (Float)
   * `createdAt` (DateTime)

2. **`FreelancerProfile`**

   * `id` (String, PK)
   * `userId` (String, Unique, FK -> User)
   * `headline` (String)
   * `bio` (String)
   * `isHobbyist` (Boolean, default true)
   * `isNewSeller` (Boolean — true if `completedGigs < 5` or account < 30 days old; used for **M6 Boost**)
   * `completedGigs` (Int, default 0)
   * `avgRating` (Float, default 0)
   * `reviewCount` (Int, default 0)
   * `responseTimeMins` (Int, default 15)
   * `serviceRadiusKm` (Float, default 5.0)
   * `meetsInPerson` (Boolean, default true)
   * `offersRemote` (Boolean, default false)
   * `availabilityJson` (String — JSON array of available days/time slots)

3. **`ServiceListing`**

   * `id` (String, PK)
   * `freelancerId` (String, FK -> FreelancerProfile)
   * `title` (String)
   * `category` (String — e.g., `"Music & Lessons"`, `"Tutoring"`, `"Home & Repair"`, `"Creative & Design"`, `"Tech & Side Projects"`, `"Fitness & Wellness"`, `"Handmade & Crafts"`)
   * `description` (String)
   * `pricingType` (Enum: `HOURLY`, `FIXED`, `PER_SESSION`)
   * `basePrice` (Float)
   * `supportsRecurring` (Boolean, default true)
   * `tags` (String — comma-separated)
   * `portfolioUrls` (String — JSON array of image URLs)
   * `isActive` (Boolean, default true)
   * `createdAt` (DateTime)

4. **`PricingBenchmark`** (Powers **M7**)

   * `id` (String, PK)
   * `category` (String, Unique)
   * `unit` (String — e.g., `"per hour"`, `"per session"`, `"per project"`)
   * `localMinPrice` (Float)
   * `localMedianPrice` (Float)
   * `localMaxPrice` (Float)
   * `proAgencyAvgPrice` (Float — shows how much clients save by hiring a local hobbyist)
   * `sampleSize` (Int)

5. **`Conversation`** & **`Message`** (Powers **M3**)

   * `Conversation`: `id`, `clientId`, `freelancerId`, `listingId` (optional), `updatedAt`
   * `Message`: `id`, `conversationId`, `senderId`, `content` (String), `type` (Enum: `TEXT`, `QUOTE_CARD`, `SYSTEM`), `quotePrice` (Float, optional), `quoteFrequency` (Enum: `ONE_TIME`, `WEEKLY`, `BIWEEKLY`, `MONTHLY`, optional), `quoteStatus` (Enum: `PENDING`, `ACCEPTED`, `DECLINED`, optional), `isRead` (Boolean, default false), `readAt` (DateTime, optional), `createdAt`

6. **`Booking`** (Powers **Recurring Booking** & **M4**)

   * `id` (String, PK)
   * `clientId` (String, FK -> User)
   * `freelancerId` (String, FK -> User)
   * `listingId` (String, FK -> ServiceListing)
   * `agreedPrice` (Float)
   * `scheduledDate` (DateTime)
   * `locationNote` (String — e.g., "Client's home", "Local library", "Online")
   * `isRecurring` (Boolean, default false)
   * `recurrenceRule` (Enum: `NONE`, `WEEKLY`, `BIWEEKLY`, `MONTHLY`)
   * `status` (Enum: `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`)
   * `paymentMethod` (Enum: `PAY_ON_MEET`, `UPI_DIRECT`, `PLATFORM_ESCROW_MOCK` — solves the DTL report's weak-part financing friction)
   * `hasReview` (Boolean, default false)
   * `createdAt` (DateTime)

7. **`Review`** (Powers **M4**)

   * `id` (String, PK)
   * `bookingId` (String, Unique, FK -> Booking)
   * `reviewerId` (String, FK -> User)
   * `freelancerId` (String, FK -> FreelancerProfile)
   * `rating` (Int, 1–5)
   * `punctualityRating` (Int, 1–5)
   * `valueRating` (Int, 1–5)
   * `comment` (String)
   * `createdAt` (DateTime)

8. **`LocalRequest`** (Solves the DTL report's "Empty Search State" challenge)

   * `id` (String, PK)
   * `clientId` (String, FK -> User)
   * `category` (String)
   * `title` (String)
   * `description` (String)
   * `budgetMax` (Float)
   * `neighborhood` (String)
   * `latitude` (Float)
   * `longitude` (Float)
   * `radiusKm` (Float)
   * `status` (Enum: `OPEN`, `FILLED`)
   * `createdAt` (DateTime)

---

## 4. BACKEND API ARCHITECTURE & CORE ALGORITHMS

### A. Geospatial Search + M6 New-Seller Boost Algorithm (`GET /api/listings/search`)

* **Query Params:** `q` (keyword), `category`, `lat`, `lng`, `radiusKm` (1, 2, 5, 10, 25, 50), `maxPrice`, `meetsInPerson`, `supportsRecurring`, `sort` (`recommended`, `nearest`, `price_asc`, `rating`).
* **Backend Logic:**
  1. Start a high-resolution timer (`performance.now()`) to return `latencyMs` in the JSON response (proves **M2**).
  2. Calculate exact Haversine distance in km between `(lat, lng)` and each freelancer's `(latitude, longitude)`. Filter out listings where `distanceKm > radiusKm`.
  3. **M6 New-Seller Impression Share Algorithm (when `sort=recommended`):**
     * Partition matching listings into `establishedPool` (`reviewCount >= 3`) and `newTalentPool` (`isNewSeller === true` or `reviewCount < 3`).
     * Sort both pools by relevance + proximity score.
     * Interleave results so that **2 out of every 10 slots (20%, right in the 15–25% target window)** — specifically slots #3 and #8 in the Top 10 — are guaranteed to showcase `newTalentPool` hobbyists, tagged with `boostedNewTalent: true`.
  4. Return `{ listings, totalCount, latencyMs, newSellerSharePercent }`.

### B. Local Pricing Estimator (`GET /api/pricing/estimate`)

* **Query Params:** `category`, `hoursOrSessions`, `isRecurring`.
* **Backend Logic:** Looks up `PricingBenchmark` for the category, calculates estimated local hobbyist range (`min`, `median`, `max`), applies a 10% recurring discount suggestion if `isRecurring=true`, and compares it against `proAgencyAvgPrice` to show `"Estimated Savings vs. Agencies"`.

### C. Ultra-Fast Onboarding (`POST /api/onboarding/publish`)

* **Payload:** `{ headline, bio, category, title, description, pricingType, basePrice, neighborhood, latitude, longitude, serviceRadiusKm, meetsInPerson, supportsRecurring, onboardingDurationSec }`.
* **Backend Logic:** Atomically updates `User.role` to `FREELANCER` (or `BOTH`), creates `FreelancerProfile` with `isNewSeller: true`, creates `ServiceListing`, and returns the live listing URL + recorded time-to-publish (**M5**).

### D. Real-Time Chat, Read Receipts & Quote Cards

* `GET /api/conversations` — Lists all user chats with unread counts and last message preview.
* `POST /api/conversations` — Finds or creates a conversation between client and freelancer for a listing.
* `GET /api/conversations/[id]/messages` — Returns messages and automatically marks incoming unread messages as `isRead: true, readAt: new Date()` (**M3**).
* `POST /api/conversations/[id]/messages` — Sends a `TEXT` message or a `QUOTE_CARD` (with `quotePrice` and `quoteFrequency`).
* `PATCH /api/messages/[id]/quote` — Client clicks **Accept Quote** or **Decline Quote**. Accepting automatically creates a confirmed `Booking` in the database and posts a `SYSTEM` confirmation message in the chat!

### E. Bookings & Recurring Schedule Engine

* `GET /api/bookings` — Returns upcoming, recurring, and completed bookings for the logged-in user (both as client and freelancer).
* `POST /api/bookings` — Direct booking creation (supports `isRecurring` + `recurrenceRule`).
* `PATCH /api/bookings/[id]/status` — Transitions booking (`PENDING` -> `CONFIRMED` -> `COMPLETED` or `CANCELLED`). When marked `COMPLETED`, increments `FreelancerProfile.completedGigs` and triggers the client's pending review prompt (**M4**).
* `POST /api/bookings/[id]/rebook` — One-click **Rebook Again** button that clones a past booking for the next week.

### F. Reviews (`POST /api/reviews`)

* Validates that the booking is `COMPLETED` and not yet reviewed.
* Creates `Review`, sets `Booking.hasReview = true`, recalculates `FreelancerProfile.avgRating` and `reviewCount` atomically.

### G. Local Requests (`GET /api/requests`, `POST /api/requests`)

* Allows clients who hit an empty search result in their radius to post a "Looking for a local hobbyist" request that nearby freelancers can view and respond to.

### H. Auth & Demo Switcher

* `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
* `POST /api/auth/demo-switch` — Accepts `{ role: 'CLIENT' | 'FREELANCER' | 'NEW_HOBBYIST' }` to instantly log in as a seeded demo user for effortless live testing.

---

## 5. COMPLETE PAGE-BY-PAGE & ELEMENT-BY-ELEMENT STRUCTURE

### Global Navigation Bar (Persistent across all pages)

* **Brand Logo** -> Navigates to `/`
* **Location Pill Button** (e.g., `📍 Indiranagar • 5 km`) -> Opens Location & Radius Quick-Selector Modal (choose preset neighborhood or click "Use My Current Location" + radius slider).
* **Nav Links:** `Explore Nearby` (`/`), `Price Estimator` (`/pricing-guide`), `Local Requests` (`/requests`), `Messages` (`/messages` with live unread badge), `Bookings` (`/bookings`).
* **Primary CTA Button:** `Become a Local Freelancer` (`/onboarding`) — hidden if already a freelancer, replaced by `My Dashboard` (`/dashboard`).
* **Demo Switcher Dropdown** (subtle utility button): Switch between `Client Demo`, `Top Freelancer Demo`, and `New Hobbyist Demo` with 1 click.
* **User Menu:** Profile, Dashboard, Logout (or Login/Sign Up buttons).

---

### Page 1: Home & Hyper-Local Discovery (`/`)

1. **Hero Search Bar:**
   * Keyword input (`"Piano teacher, bike repair, React tutor..."`)
   * Category dropdown
   * **Radius Precision Slider / Stepper (M1):** `1 km | 2 km | 5 km | 10 km | 25 km`
   * `Search Nearby` button
2. **Quick Category Filter Chips:** Horizontal scrollable buttons for all 7 categories. Clicking filters live.
3. **Filter & Sort Toolbar:**
   * Toggles: `In-Person Meetup`, `Supports Recurring`, `New Local Talent Only`
   * Max Price slider
   * Sort dropdown: `Recommended (Fair Boost)`, `Nearest First`, `Lowest Price`, `Highest Rated`
   * **Live Metrics Pill (for DTL Demo visibility):** Displays `"Found X locals in Y ms • Z% New Talent visibility"` (proves M2 & M6 live!).
4. **Listings Grid:**
   * Each **Freelancer Card** displays:
     * Avatar, Name, Neighborhood, **Exact Distance Badge** (e.g., `1.4 km away`)
     * **"Rising Local Talent" Badge** (if boosted by M6)
     * Service Title & Category
     * Price (`₹400 / session`) + `Recurring Available` tag
     * Star Rating & Review count (or `"New Hobbyist"` if 0 reviews)
     * **Two Action Buttons:** `View Profile` (goes to `/listings/[id]`) and `Quick Chat` (opens/creates conversation and navigates to `/messages?conv=[id]`).
5. **Empty Search State Handler:**
   * If 0 results in the selected radius, displays:
     * `Expand Search to 15 km` button (auto-updates radius & re-queries)
     * `Post a Local Request` button (opens modal to post to `/api/requests` so nearby hobbyists can find them).

---

### Page 2: Service & Freelancer Profile Page (`/listings/[id]`)

1. **Header & Distance Info:** Freelancer name, avatar, neighborhood, exact distance from user, `Meets In-Person` / `Remote` badges, response time badge.
2. **Service Details:** Full description, tags, portfolio gallery, availability schedule.
3. **Inline Local Price Comparison Widget (M7):**
   * Shows this freelancer's price side-by-side with the neighborhood `Local Median` and `Agency Average` (e.g., *"38% more affordable than established agencies"*).
4. **Sticky Booking & Contact Panel:**
   * **Price Calculator:** Select hours/sessions + toggle `Make this Recurring (Weekly / Bi-Weekly / Monthly)` -> live total updates.
   * **Button 1:** `Message & Negotiate` -> Creates/opens chat thread in `/messages`.
   * **Button 2:** `Request Booking` -> Opens Booking Confirmation Modal (pick date/time, meetup location note, payment preference: `Pay on Meet` / `Direct UPI`, submit -> `POST /api/bookings`).
5. **Verified Reviews Section:** List of all past reviews with star breakdowns (Overall, Punctuality, Value).

---

### Page 3: Pre-Chat Local Price Estimator (`/pricing-guide`) — Powers M7

* Interactive calculator allowing clients to estimate costs **before** messaging anyone:
  * Select Service Category
  * Select Quantity (hours/sessions)
  * Toggle `Recurring Booking`
* Displays: Local Hobbyist Min / Median / Max, Agency Average comparison, and a `Find Locals in This Budget` button that deep-links to `/` with `category` and `maxPrice` pre-applied.

---

### Page 4: 3-Step Hobbyist Onboarding Wizard (`/onboarding`) — Powers M5

* Built for < 3-minute publish time with a live step indicator (`Step 1 of 3` -> `Step 2 of 3` -> `Step 3 of 3`):
  * **Step 1 (What do you offer?):** Category selector, Service Title, Short Description, `Supports Recurring` toggle.
  * **Step 2 (Where & How?):** Neighborhood selector / GPS button, Service Radius slider (`1–25 km`), `Meets In-Person` / `Remote` toggles.
  * **Step 3 (Simple Pricing):** Shows the **Local Pricing Benchmark (M7)** for their chosen category so hobbyists know what to charge, Price input, Pricing Type (`Hourly` / `Per Session` / `Fixed`), and **`Publish Live Listing` Button**.
* On submit: Calls `POST /api/onboarding/publish`, shows a celebration screen noting their `"Rising Local Talent Boost (M6) is now ACTIVE"`, and links directly to their live listing.

---

### Page 5: Real-Time In-App Chat & Negotiation (`/messages`) — Powers M3

* **Left Sidebar:** List of conversations with avatar, listing title, last message, timestamp, and unread count badge.
* **Right Chat Window:**
  * Header with other user's name, distance, and link to the listing.
  * Scrollable message feed with **Delivered / Read (`✓✓ Read at 2:14 PM`)** indicators.
  * **Interactive Quote Cards inside Chat:**
    * Freelancers have a **`Send Custom Quote`** button next to the message input. Clicking opens an inline form: `Price`, `Frequency (One-Time / Weekly / Bi-Weekly / Monthly)`, `Note` -> sends a `QUOTE_CARD` message.
    * Clients see the Quote Card with **`Accept & Book`** and **`Decline`** buttons. Clicking `Accept & Book` hits `PATCH /api/messages/[id]/quote`, creates a live `Booking`, and updates the card status to `Accepted`.
  * Text input + `Send` button (Enter to send, optimistic UI update).

---

### Page 6: Bookings & Recurring Schedule Manager (`/bookings`)

* **Tabs:** `Upcoming`, `Recurring Series`, `Completed`, `Cancelled`.
* **Pending Review Banner (M4):** At the top of the page, if any `COMPLETED` booking has `hasReview === false`, show a prominent prompt with a **`Leave a 30-Second Review`** button.
* **Booking Cards:**
  * Displays service title, other party's name, date/time, location note, agreed price, payment method (`Pay on Meet`), and `Recurring: Weekly` badge.
  * **Action Buttons (role-aware):**
    * Freelancer on `PENDING`: `Confirm Booking` / `Decline`
    * Either party on `CONFIRMED`: `Mark as Completed` (triggers M4 review flow) / `Open Chat` / `Cancel`
    * Client on `COMPLETED`: `Leave Review` (opens Review Modal with 1–5 star selectors for Overall, Punctuality, Value + comment) and **`1-Click Rebook`** (`POST /api/bookings/[id]/rebook`).

---

### Page 7: Local Requests Board (`/requests`)

* Displays open neighborhood requests posted by clients who couldn't find a match.
* **`Post a Request`** button + modal form.
* Freelancers can click **`Offer to Help (Chat)`** on any request, which opens a pre-filled conversation with that client.

---

### Page 8: Freelancer & Client Dashboard (`/dashboard`)

* **Summary Stat Cards:** Active Bookings, Unread Messages, Avg Rating, Completed Gigs, and **New-Seller Boost Status** (active/graduated).
* **My Listings Manager (for Freelancers):** Toggle listing `Active / Paused`, edit base price, or `+ Add Another Service`.

---

## 6. PRE-SEEDED DEMO DATA (`prisma/seed.ts`)

Create a rich seed script that runs automatically and populates:

* **7 `PricingBenchmark` records** (covering all 7 categories with realistic local rates).
* **12+ Realistic Local Freelancers** scattered across 1km–15km of a central city coordinate (e.g., New Delhi / Bengaluru neighborhoods), including:
  * Established local freelancers (5–15 reviews, 4.7–4.9★)
  * **4 Brand-New Hobbyists** (`isNewSeller: true`, `reviewCount: 0–1`) so the **M6 New-Seller Boost** is visibly working on the very first page load!
* **3 Demo Accounts** for the 1-click Demo Switcher (`client@demo.com`, `freelancer@demo.com`, `newhobbyist@demo.com`).
* **2 Pre-populated Conversations** (one with a pending `QUOTE_CARD` ready to accept!).
* **3 Pre-populated Bookings** (1 Upcoming Recurring Weekly Piano Lesson, 1 Pending, 1 Completed without a review yet so the **M4 Review Prompt** is immediately testable).
* **2 Open Local Requests** on `/requests`.

---

## 7. VERIFICATION & COMPLETION CHECKLIST

Before finishing, Antigravity MUST:

1. Run `npx prisma db push` and `npx prisma db seed` and verify zero errors.
2. Start the dev server and verify all core flows end-to-end:
   * Search with radius filter (1km vs 10km) returns different results and displays latency + M6 New-Seller share.
   * Price Estimator calculates and deep-links to search.
   * 3-step Onboarding publishes a new listing to the database.
   * Chat sends messages, updates read receipts, and Quote Card acceptance creates a real Booking.
   * Marking a booking complete triggers the Review Modal and updates the freelancer's rating.
3. Ensure `npm run build` passes cleanly with zero TypeScript or ESLint errors.