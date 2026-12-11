<div align="center">

![ReviewBoxd Banner](docs/images/banner.jpg)

# 🎬 ReviewBoxd

**Track films and TV series you've watched, save what you want to see, rate with half-stars, and share your reviews.**

[![Next.js](https://img.shields.io/badge/Next.js-15.5-0A0B0F?style=for-the-badge&logo=nextdotjs&logoColor=D4AF37)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-0A0B0F?style=for-the-badge&logo=react&logoColor=D4AF37)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-0A0B0F?style=for-the-badge&logo=express&logoColor=D4AF37)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-0A0B0F?style=for-the-badge&logo=prisma&logoColor=D4AF37)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-0A0B0F?style=for-the-badge&logo=postgresql&logoColor=D4AF37)](https://neon.tech/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0A0B0F?style=for-the-badge&logo=tailwindcss&logoColor=D4AF37)](https://tailwindcss.com/)

</div>

---

## ✨ Features

- **Midnight Cinema & Champagne Gold UI:** Obsidian backdrop (`#0A0B0F`), frosted sticky navbar, champagne gold (`#D4AF37`) accents, and a sequentially loading background poster wall with a soft random-tile glow.
- **Discovery Homepage:**
  - **Popular Movies & TV Shows This Week:** 10-card horizontal scrollable rows with a **Top 50** card at the end linking to `/popular/movies` and `/popular/shows`.
  - **Upcoming Movies & Series:** Strictly future releases (`release_date > today`) sorted in ascending chronological order with formatted dates and platform badges (`In Theatres`, `On Netflix`, `On Prime Video`, `On Max`, `On Apple TV+`, `On Disney+`).
  - **Just Reviewed:** Carousel highlighting recently reviewed titles from the community.
- **Direct Catalog & Search:** Instant access to paginated `/movies` and `/series` catalogs (100 titles per page) and multi-search across movies and TV shows at `/search/[query]`.
- **Rich Movie & Series Detail Pages (`/content/[media_type]/[id]`):**
  - Displays TMDB ratings, vote counts, runtime / seasons & episodes, status, language, genres, release/air dates, budget & box office revenue, creators, networks, IMDb & official site links, and Cast / Crew / Details tabs.
  - **Letterboxd-Style Tracking & Half-Star Ratings:**
    - **Watch → Watched** (`#10B981`), **Love → Loved** (`#E11D48`), and **Watchlist → Added** (`#D4AF37`) states persisted in PostgreSQL across reloads.
    - Interactive **0.5–5.0 half-star rating** bar (greyish-white default, gold hover preview, permanent gold save; rating automatically marks a title watched).
    - **Review or Log** modal with half-star rating and written review persistence.
  - **Reviews & Similar Titles:** Displays community and personal reviews on the detail page, plus a 10-item horizontal **Similar Movies / Similar TV Shows** row linking to `/content/[media_type]/[id]/similar`.
- **User Library & Authentication:**
  - Credentials & Google OAuth via NextAuth.js.
  - Dedicated pages for Profile (`/profile/[username]`), Watched Movies (`/movie/[username]`), Watched Series (`/series/[username]`), Reviews (`/reviews/[username]` with `All` / `Movies` / `Series` filters), Watchlist (`/watchlist/[username]`), and Diary (`/diary/[username]`).
- **Performance Optimizations:** React `cache()` request deduplication, Next.js ISR revalidation, backend in-memory TTL caching (`cachedFetch`) with startup pre-warming (`warmCache()`), and `w342` / `w500` / `w1280` TMDB image sizing.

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

### 1. Service & Caching Architecture

```mermaid
flowchart LR
    U["User Browser"] -->|HTTP| FE["Next.js 15 Frontend (:3000)"]

    subgraph FrontendLayer["Frontend (Next.js App Router)"]
        FE --> AUTH["NextAuth.js + API Routes"]
        FE --> SSR["Server Components (React cache + ISR)"]
    end

    AUTH -->|Prisma Client| DB[("PostgreSQL (Neon)")]
    SSR -->|Read User State & Reviews| DB
    SSR -->|REST API| BE["Express Backend (:4000)"]

    subgraph BackendLayer["Backend & Caching"]
        BE --> CACHE["In-Memory TTL Cache + Startup Warm-Up"]
    end

    CACHE -->|Primary / Local| PX["Proxy Server (:3001)"]
    CACHE -->|Fallback / Remote| VERCEL["Deployed Vercel Proxy"]
    PX -->|Bearer Token| TMDB["TMDB v3 API"]
    VERCEL -->|Bearer Token| TMDB
```

### 2. User Activity & Review Persistence Flow

```mermaid
flowchart TD
    START["Visit /content/movie/id or /content/tv/id"] --> CHECK{"Authenticated Session?"}
    CHECK -- No --> PROMPT["Show Sign In Prompt + Share"]
    CHECK -- Yes --> LOAD["Load Persisted Status (watched, liked, inWatchlist, rating)"]

    LOAD --> WATCH["Click Watch -> Watched"]
    LOAD --> LOVE["Click Love -> Loved"]
    LOAD --> WL["Click Watchlist -> Added"]
    LOAD --> STAR["Click 0.5-5.0 Star Rating"]
    LOAD --> REV["Click Review or Log"]

    WATCH -->|POST /api/watchedMovie| DB1[("Upsert Media & Toggle WatchedMovie\n(Clears Watchlist if watched)")]
    LOVE -->|POST /api/watchedMovie/like| DB2[("Toggle WatchedMovie.liked")]
    WL -->|POST /api/watchlist| DB3[("Upsert Media & Toggle Watchlist")]
    STAR -->|POST /api/review action: saveRating| DB4[("Ensure Watched + Save Float Rating")]
    REV -->|POST /api/review action: saveReview| DB5[("Ensure Watched + Save Review & Rating")]

    DB1 --> REFRESH["router.refresh() & Persist Across Reloads"]
    DB2 --> REFRESH
    DB3 --> REFRESH
    DB4 --> REFRESH
    DB5 --> REFRESH

    REFRESH --> PAGES["Reflected on /profile, /movie, /series, /reviews, /watchlist"]
```

---

## 🧱 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15.5.2 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion, Zustand, Lucide & React Icons |
| **Auth & ORM** | NextAuth.js 4 (Credentials + Google Provider), Prisma 6, PostgreSQL (Neon), bcrypt |
| **Backend** | Node.js, Express 5, TypeScript, Axios, In-Memory TTL Cache |
| **TMDB Proxy** | Express 5, TypeScript, Axios, TMDB v3 API (`discover`, `movie`, `tv`, `credits`, `similar`, `watch/providers`) |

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
│   ├── prisma/schema.prisma      # User, Media, Watchlist, WatchedMovie, Reviews, ReviewReply
│   └── src/
│       ├── app/                  # App Router pages & /api routes
│       ├── components/           # Navbar, HomeClient, UpcomingCard, MediaActionCard, StarRating, etc.
│       ├── icons/                # Custom & react-icons wrappers
│       └── lib/                  # Prisma client, auth, TMDB fetchers, user media status
├── backend/                      # Express API server with TTL cache & fallbacks (:4000)
│   └── src/
│       ├── index.ts
│       └── routes/movies.ts
└── proxy-server/                 # Express TMDB proxy service (:3001)
    └── src/index.ts
```

---

## ⚙️ Environment Variables

Create `.env` files in `frontend/`, `backend/`, and `proxy-server/`:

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
| `GET` | `/movies/page/:page` | Paginated movie catalog (100 per page) |
| `GET` | `/series/page/:page` | Paginated series catalog (100 per page) |
| `GET` | `/content/:media_type/:id` | Detailed movie/series metadata + cast & crew |
| `GET` | `/content/:media_type/:id/similar?limit=10\|40` | Similar movies or TV series |
| `GET` | `/search?q=...` | Multi-search across movies and TV shows |
| `GET` | `/posters` | Cached `w342` poster URLs for the background wall |

### Frontend API Routes (`:3000/api`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register a new account |
| `GET/POST` | `/api/watchedMovie` | Toggle watched state & fetch user's watched history |
| `POST` | `/api/watchedMovie/like` | Toggle `liked` state on a watched movie/series |
| `GET/POST` | `/api/watchlist` | Toggle & fetch user's watchlist |
| `POST` | `/api/review` | Save half-star ratings (`saveRating`) or full reviews (`saveReview`) |
