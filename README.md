# AuraMeal — AI Food & Macro Tracker

An Apple Health–inspired Progressive Web App (PWA) for effortless nutrition tracking. Snap a photo of your meal, describe what you ate, or scan a barcode to get instant AI-powered calorie and macro estimates, backed by per-user cloud sync and interactive health analytics.

---

## Features

- **AI Meal Analysis (Photo & Text)** — Powered by Google Gemini (`@google/genai`), estimating calories, protein, carbs, fat, fiber, sugar, confidence score, and concise nutrition notes using structured JSON schemas.
- **Barcode Nutrition Lookup** — Look up packaged foods by UPC/EAN barcode via the Open Food Facts API (`/api/barcode/[code]`).
- **Apple Health–Inspired Dashboard** — Concentric macro rings, weekly activity rings, daily logging streaks, water intake tracker, Recharts calorie & macro trend charts, and an **AI Daily Coach** report modal.
- **Quick Favorites & History** — 1-tap re-logging of frequent meals, date-grouped meal history, and editable meal details.
- **Weight & BMI Tracking** — Log weight trends over time with interactive charts and customizable target goals (`/weight`, `/profile/goals`).
- **Apple Health Sync (iOS Shortcuts)** — Webhook endpoint (`/api/health-sync`) to sync active calories and step counts from iOS Shortcuts automation.
- **Multi-Tenant Google Sheets Backend** — Automatically provisions isolated per-user worksheet tabs (`Meals`, `Weight`, `Health`) in a Google Spreadsheet.
- **Google OAuth via Supabase** — Secure authentication and route protection with Next.js Middleware and Supabase SSR.
- **Data Export & PWA Support** — Export meal logs to CSV, toggle light/dark themes, and install as a mobile or desktop PWA.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Animation:** Tailwind CSS v4, Framer Motion, Lucide Icons
- **Charts:** Recharts
- **AI:** Google Gemini (`@google/genai`)
- **Auth:** Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- **Storage:** Google Sheets API (`googleapis`) + local state persistence

---

## Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 20+
- A [Supabase](https://supabase.com/) project with **Google OAuth** enabled
- A [Google Gemini API key](https://aistudio.google.com/app/apikey)
- A [Google Cloud Service Account](https://console.cloud.google.com/) with the **Google Sheets API** enabled and Editor access to a target Google Spreadsheet

### 2. Installation

```bash
git clone <your-repo-url>
cd aurameal
npm install
```

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase public anon key |
| `GEMINI_API_KEY` | Server-side Google Gemini API key |
| `GEMINI_MODEL` | Gemini model ID (defaults to `gemini-3.5-flash`) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Service account email for Google Sheets access |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Service account private key (with `\n` newlines escaped) |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | Target Google Spreadsheet ID shared with the service account |

> **Note:** `.env.local` is excluded by `.gitignore` and never committed. All AI and Google Sheets calls run exclusively inside server-side API route handlers.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```text
src/
  app/
    api/
      analyze-meal/       # Gemini photo/text meal nutrition analysis
      barcode/[code]/     # Open Food Facts barcode nutrition lookup
      daily-summary/      # Gemini AI daily coaching summary
      health-sync/        # Apple Health iOS Shortcuts webhook
      meals/              # Per-user Google Sheets CRUD for meals
      weight/             # Per-user Google Sheets CRUD for weight entries
    auth/callback/        # Supabase OAuth callback handler
    history/              # Date-grouped meal history
    log/                  # Photo, text, barcode & manual meal logging
    login/                # Google OAuth sign-in screen
    meal/[id]/            # Meal detail view
    profile/              # Settings, goals, iOS Shortcuts setup & CSV export
    weight/               # Weight & BMI trend tracker
    page.tsx              # Main dashboard
  components/             # Reusable UI, layout & dashboard components
  lib/                    # Gemini client, Google Sheets helpers, store & utilities
  types/                  # Shared TypeScript interfaces
  utils/supabase/         # Browser & server Supabase clients
  middleware.ts           # Auth session refresh & protected route redirects
public/                   # PWA manifest, service worker & icons
```

---

## Deployment

Deploy directly to [Vercel](https://vercel.com/) and configure the environment variables listed above in your project settings. Ensure your production domain's `/auth/callback` URL is added to your Supabase Auth redirect allowlist.

---

## License

This project is open source and available under the [MIT License](LICENSE).
