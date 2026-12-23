<div align="center">

![ReviewBoxd Banner](docs/images/banner.jpg)

# 🎬 ReviewBoxd

**Track films and TV series you've watched, save what you want to see, rate with half-stars, log your diary, and get Gemini AI recommendations verified against TMDB.**

[![Next.js](https://img.shields.io/badge/Next.js-15.5-0A0B0F?style=for-the-badge&logo=nextdotjs&logoColor=D4AF37)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-0A0B0F?style=for-the-badge&logo=react&logoColor=D4AF37)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-0A0B0F?style=for-the-badge&logo=express&logoColor=D4AF37)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-0A0B0F?style=for-the-badge&logo=prisma&logoColor=D4AF37)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-0A0B0F?style=for-the-badge&logo=postgresql&logoColor=D4AF37)](https://neon.tech/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0A0B0F?style=for-the-badge&logo=tailwindcss&logoColor=D4AF37)](https://tailwindcss.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini-Flash_AI-0A0B0F?style=for-the-badge&logo=googlegemini&logoColor=D4AF37)](https://ai.google.dev/)

</div>

---

## ✨ Features

- **Midnight Cinema & Champagne Gold UI:** Obsidian backdrop (`#0A0B0F`), frosted sticky navbar, champagne gold (`#D4AF37`) accents, a sequentially loading background poster wall with a soft random-tile glow, and a **Cinema Projector Beam** top progress bar & delayed loader (`CinemaLoader`).
- **Ask AI (`/ask-ai`, Auth-Gated):**
  - **Based on Your Watch History:** Analyzes up to your latest 10 watched titles rated `> 3★` (displayed as seed poster cards), excludes already watched and watchlisted items, supports instant client-side `All / Movies / Series` filters, and refreshes batches on demand.
  - **Explore by Genre:** Choose **Both**, **Movies**, or **TV Series** and multi-select 2–5 TMDB genres with AND-intersection discovery and AI curation.
  - **Ask AI Anything:** Natural-language cinema prompts (e.g., *"Recommend me 10 movies similar to Interstellar"*) parsed into structured TMDB discovery/similarity filters, returning verified TMDB records with AI-generated reasons and direct **Watchlist** buttons.
- **Discovery Homepage:**
  - **Currently Watching (Auth-Only, Auto-Hidden When Empty):** Appears above Popular Movies whenever you have an in-progress TV series, showing the next unwatched aired episode still/poster, `SxxExx` badge, episode & series name, progress bar, and a quick **Mark Watched** button.
  - **Popular Movies & TV Shows This Week:** 10-card horizontal scrollable rows with a **Top 50** card at the end linking to `/popular/movies` and `/popular/shows`.
  - **Upcoming Movies & Series:** Strictly future releases (`release_date > today`) sorted in ascending chronological order with formatted dates and platform badges (`In Theatres`, `On Netflix`, `On Prime Video`, `On Max`, `On Apple TV+`, `On Disney+`).
  - **Just Reviewed:** Responsive 1 / 2 / 3-column grid of square review cards showing the poster, title/year, half-star rating, heart indicator, review excerpt, reviewer avatar/username, and date.
- **Compact Catalog, Library & Search:** 8-posters-per-row, 40-posters-per-page layouts across `/movies`, `/series`, `/movie/[username]`, `/series/[username]`, and SSR `/watchlist/[username]`, plus verified multi-search at `/search/[query]` across **Movies, TV Series, Actors, and Directors** (filter tabs, `w185` portraits, title counts, and automatic filtering of empty profiles).
- **Rich Movie & Series Detail Pages (`/content/[media_type]/[id]`):**
  - Displays TMDB ratings, vote counts, runtime / seasons & episodes, status (plus **next episode number & air date** for ongoing series), language, genres, release/air dates, budget & box office revenue, creators, networks, IMDb & official site links, **Where to Watch** box below **Watch Trailer** (OTT/rent/network logos or **In Theatres** badge for movies), Cast / Crew tabs (hides *More Cast/Crew* when `≤ 10` members), and 10 **Hybrid Multi-Signal Similar Movies / TV Shows**.
  - **Web Series Episode Tracking & Reviews:** Season selector pills with completion progress, per-episode **Watch / Watched** tracking, **Mark Season Watched** bulk toggle, automatic full-series sync when toggling Watch on the main card, `To Be Released` gating for unaired episodes, and expandable `0.5–5.0` half-star episode ratings & community reviews.
  - **Letterboxd-Style Tracking & Half-Star Ratings:**
    - **Watch → Watched** (`#10B981`), **Love → Loved** (`#E11D48`), and **Watchlist → Added** (`#D4AF37`) persisted across reloads.
    - Interactive **0.5–5.0 half-star rating** bar and **"I Watched..."** review modal featuring a **Watched On** calendar date picker to backdate or log past watches directly to your **Diary** (`/diary/[username]`).
- **Profile, Account Settings & QR Sharing:**
  - Profile page (`/profile/[username]`) with avatar, bio, social links, 5 library stat counters, 4-poster recent activity, recent reviews, movies/series watchlists, and diary sidebar.
  - Dedicated **Account Settings** (`/settings`) for editing first/last name, email, X handle, bio, website, and uploading/linking profile pictures.
  - **Share Profile & QR Code** menu (`OptionsIcon`) to copy your profile URL or generate/download a scannable QR code.
- **Performance & Architecture Optimizations:**
  - Next.js `<Image>` optimization (`AVIF`/`WebP`, blur placeholders, responsive `sizes`, selective `priority` preloading) and SSR `/watchlist/[username]`.
  - Consolidated `PosterCard` / `MediaActionCard` components, zero client-bundle `axios`, Prisma query consolidation (profile queries reduced from 11 to 3), and secondary PostgreSQL indexes on `Watchlist`, `WatchedMovie`, and `Reviews`.
  - In-memory TTL caching + inflight request deduplication in both `proxy-server` and `backend` (`cachedFetch` + startup `warmCache()`).

---

## 📸 Screenshots

| Home Page | Movie & Series Detail Page |
| :---: | :---: |
| ![ReviewBoxd Home](docs/images/home.png) | ![Movie Detail Page](docs/images/movie-detail.png) |

| Top 50 Popular Movies | Movies Catalog |
| :---: | :---: |
| ![Top 50 Popular Movies](docs/images/top50-movies.png) | ![Movies Catalog](docs/images/movies-catalog.png) |

---

## 🗺️ System Architecture & Flowcharts

### 1. Service, AI & Caching Architecture

```mermaid
flowchart LR
    U["User Browser"] -->|HTTP| FE["Next.js 15 Frontend (:3000)"]

    subgraph FrontendLayer["Frontend (Next.js App Router)"]
        FE --> AUTH["NextAuth.js + API Routes"]
        FE --> SSR["Server Components (SSR + React cache + ISR)"]
    end

    AUTH -->|Prisma Client| DB[("PostgreSQL (Neon)")]
    SSR -->|Read User State, Watchlist & Diary| DB
    AUTH -->|REST API| BE["Express Backend (:4000)"]
    SSR -->|REST API| BE

    subgraph BackendLayer["Backend, AI & Caching"]
        BE --> CACHE["In-Memory TTL Cache + Warm-Up"]
        BE --> AI["Gemini Flash AI Service (ai.service.ts)"]
    end

    CACHE -->|Primary / Local| PX["Cached Proxy Server (:3001)"]
    CACHE -->|Fallback / Remote| VERCEL["Deployed Vercel Proxy"]
    PX -->|Bearer Token| TMDB["TMDB v3 API"]
    VERCEL -->|Bearer Token| TMDB
    AI -->|Structured JSON| GEM["Google Gemini API"]
```

### 2. User Activity & Ask AI Recommendation Flow

```mermaid
flowchart TD
    START["Visit /content/:type/:id or /ask-ai"] --> CHECK{"Authenticated Session?"}
    CHECK -- No --> PROMPT["Show Sign In Gate / Prompt"]
    CHECK -- Yes --> ACT["Log Activity or Open Ask AI"]

    ACT --> WATCH["Watch / Love / Watchlist / Rate"]
    ACT --> DIARY["Review + Watched On Date Picker"]
    ACT --> ASK["Ask AI: History | Genre | Prompt"]

    WATCH --> DB1[("PostgreSQL via /api/watchedMovie, /api/watchlist, /api/review")]
    DIARY --> DB1
    ASK --> PRISMA["Fetch Qualifying >3★ Seeds & Exclusions"]
    PRISMA --> TMDB_POOL["Fetch TMDB Candidates via Proxy"]
    TMDB_POOL --> GEMINI["Gemini Flash Ranks & Explains Verified TMDB IDs"]
    GEMINI --> CARDS["Render Verified Recommendation Cards + Watchlist Toggle"]
```

---

## 🧱 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15.5.2 (App Router, `next/image`), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion, Zustand, QRCode, Lucide & React Icons |
| **Auth & ORM** | NextAuth.js 4 (Credentials + Google Provider), Prisma 6, PostgreSQL (Neon), bcrypt |
| **Backend & AI** | Node.js, Express 5, TypeScript, Axios, Google Gemini Flash API (`ai.service.ts`), In-Memory TTL Cache |
| **TMDB Proxy** | Express 5, TypeScript, Axios, In-Memory TTL Cache + Request Deduplication, TMDB v3 API |

---

## 📁 Project Structure

```text
ReviewBoxd/
├── package.json                  # Root orchestration scripts (dev, dev:core, build, install:all)
├── scripts/
│   └── dev.mjs                   # Multi-service dev runner with colored logs & clean shutdown
├── docs/
│   └── images/                   # README banner & live application screenshots
├── frontend/                     # Next.js 15 frontend + NextAuth + Prisma API routes (:3000)
│   ├── prisma/schema.prisma      # User, Media, Watchlist, WatchedMovie, Reviews, ReviewReply, ReviewLike, EpisodeReview, EpisodeWatch
│   └── src/
│       ├── app/                  # App Router pages (/ask-ai, /settings, /profile, /diary, /person, etc.) & /api routes
│       ├── components/           # Navbar, CurrentlyWatching, RecentReviews, EpisodesSection, WhereToWatchBox, AskAiClient, etc.
│       ├── icons/                # Custom & react-icons wrappers
│       └── lib/                  # Prisma client, auth, TMDB fetchers, episodeWatch, currentlyWatching, recentReviews
├── backend/                      # Express API server with TTL cache, hybrid similarity, Gemini AI (:4000)
│   ├── .env.example              # Backend environment template (includes GEMINI_API_KEY placeholder)
│   └── src/
│       ├── index.ts
│       ├── routes/
│       │   ├── movies.ts
│       │   └── recommendations.ts
│       └── services/
│           ├── ai.service.ts
│           ├── recommendation.service.ts
│           └── similar.service.ts
└── proxy-server/                 # Cached Express TMDB proxy service (:3001)
    └── src/index.ts
```

---

## ⚙️ Environment Variables

Create `.env` files in `frontend/`, `backend/` (see `backend/.env.example`), and `proxy-server/`:

### `frontend/.env`
```env
DATABASE_URL="postgresql://..."
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
CALLBACK_URL="http://localhost:3000/api/auth/callback/google"
NEXTAUTH_SECRET="your-nextauth-secret"
NEXTAUTH_URL="http://localhost:3000"
BACKEND_URL="http://localhost:4000"
```

### `backend/.env`
```env
DATABASE_URL="postgresql://..."
PORT_BACKEND="4000"
PROXY_BASE_URL="http://localhost:3001"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
```

### `proxy-server/.env`
```env
TMDB_API_KEY="your-tmdb-api-key"
TMDB_BEARER_TOKEN="your-tmdb-read-access-token"
PORT_SERVER="3001"
```

---

## 🚀 Getting Started

### 1. Install dependencies across all services
```bash
npm run install:all
```

### 2. Sync database schema & generate Prisma Client
```bash
cd frontend
npx prisma db push
npx prisma generate
cd ..
```

### 3. Run all servers with one command
From the root `ReviewBoxd` directory:
```bash
npm run dev
```
This starts all three services simultaneously with `[backend]`, `[proxy]`, and `[frontend]` prefixed logs:
- **Frontend:** `http://localhost:3000`
- **Backend:** `http://localhost:4000`
- **Proxy Server:** `http://localhost:3001`

### Other root commands
```bash
npm run dev:core   # Starts only backend + frontend (--no-proxy)
npm run build      # Builds backend, proxy-server, and frontend
```

---

## 🔌 API Overview

### Backend Endpoints (`:4000`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/movies/popular?limit=20\|50` | Popular movies (10 on home, 50 on `/popular/movies`) |
| `GET` | `/tv/popular?limit=20\|50` | Popular TV series (10 on home, 50 on `/popular/shows`) |
| `GET` | `/movies/upcoming` | Upcoming movies (`> today`, ascending date + release place) |
| `GET` | `/tv/upcoming` | Upcoming TV series (`> today`, ascending date + platform) |
| `GET` | `/movies/page/:page` | Paginated movie catalog (40 per page) |
| `GET` | `/series/page/:page` | Paginated series catalog (40 per page) |
| `GET` | `/content/:media_type/:id` | Detailed movie/series metadata, watch availability, trailer key, cast & crew |
| `GET` | `/content/:media_type/:id/similar?limit=10\|40` | Hybrid multi-signal similar movies or TV series |
| `GET` | `/content/tv/:id/season/:season` | Cached season episode list & metadata |
| `GET` | `/person/:id?role=actor\|director\|crew` | Person profile & filmography credits |
| `GET` | `/search?q=...` | Multi-search across movies, TV series, and verified actors/directors |
| `GET` | `/posters` | Cached `w342` poster URLs for the background wall |
| `GET` | `/api/recommendations/genres` | Cached TMDB movie & TV genre lists |
| `POST` | `/api/recommendations/watch-history` | Gemini-ranked TMDB picks from recent `> 3★` watched seeds |
| `POST` | `/api/recommendations/genre` | Multi-genre intersection TMDB + Gemini recommendations |
| `POST` | `/api/recommendations/ask` | Natural-language Ask AI prompt filter extraction & ranking |

### Frontend API Routes (`:3000/api`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register a new account |
| `GET` | `/api/posters` | Cached proxy route for background wall posters |
| `PUT` | `/api/profile` | Update user profile details & avatar |
| `GET/POST` | `/api/watchedMovie` | Toggle watched state (syncs full episode list for TV series) & fetch history |
| `POST` | `/api/watchedMovie/like` | Toggle `liked` state on a watched movie/series |
| `GET/POST` | `/api/watchlist` | Toggle & fetch user's watchlist |
| `POST` | `/api/review` | Save half-star ratings (`saveRating`) or reviews with `watchedAt` (`saveReview`) |
| `GET` | `/api/tv/season` | Server-side proxy for cached TV season episodes |
| `GET/POST/DELETE` | `/api/episode-review` | Fetch, upsert (auto-marks episode watched), and delete episode ratings/reviews |
| `GET/POST` | `/api/episode-watch` | Track individual episodes, whole seasons, or full series watched |
| `GET` | `/api/currently-watching` | Next unwatched aired episode for each in-progress TV series |
| `GET` | `/api/recommendations/watch-history` | Auth-gated Ask AI watch history endpoint |
| `GET` | `/api/recommendations/genres` | Auth-gated Ask AI genres endpoint |
| `POST` | `/api/recommendations/genre` | Auth-gated Ask AI multi-genre endpoint |
| `POST` | `/api/recommendations/ask` | Auth-gated Ask AI prompt endpoint |
