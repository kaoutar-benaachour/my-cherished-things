# Vaultivo

A full-stack inventory app for keeping track of personal belongings. Each item records its category, location, date, value, reference and photos, and is stored per user account behind a REST API.

**Live demo:** [vaultivo.vercel.app](https://vaultivo.vercel.app/)

![The Vaultivo main page, with search, categories and item photos](docs/screenshots/home.jpg)

| Dashboard | Dark mode |
| --- | --- |
| ![Total value, value by category and location, and the most valuable items](docs/screenshots/dashboard.jpg) | ![The items page in dark mode](docs/screenshots/dark.jpg) |

| Item page | Sign-in page |
| --- | --- |
| ![An item with its photos and details](docs/screenshots/item.jpg) | ![The sign-in page, with a button to try the demo](docs/screenshots/login.jpg) |

On the sign-in page, either:

- choose **Try the demo** to explore with sample items. The demo runs entirely in your browser: changes are saved locally and can be reset at any time. The AI features work in the demo too.
- or choose **Create an account** to use the live API and database, with your own items and photos.

## Tech stack

**Frontend** (`frontend/`)
- React 18 and TypeScript, built with Vite
- TanStack Query for server data, React Router for pages
- Tailwind CSS and shadcn/ui
- Vitest and Testing Library

**Backend** (`backend/`)
- Node.js, Express 5 and TypeScript
- Prisma with PostgreSQL (Supabase)
- JWT authentication with access and refresh tokens, passwords hashed with bcrypt
- Photo uploads with Multer, stored in Supabase Storage (or on disk in development)
- Google Gemini API for AI photo suggestions and plain-language search
- Vitest and Supertest

Both parts are deployed on Vercel; the API runs as a serverless function.

## Features

- Sign-up and sign-in with short-lived access tokens, refreshed automatically by the frontend; passwords need at least 8 characters
- Items with name, category, location, notes, date, value, reference and client details
- Multiple photos per item, uploaded with the item (images only, up to 10 at a time). Large photos are shrunk in the browser before upload, to fit the host's request limit
- AI photo suggestions: Gemini suggests an item's name, category, description and value from its photo (signed-in users)
- AI search: type a sentence such as "electronics in the office over $200" and Gemini turns it into filters, shown as chips you can clear. Gemini sees only the sentence, never your items. Both AI features use the free tier and share a limit of 20 requests per user every 10 minutes. In the demo they need no account and are limited to 15 requests per visitor every 10 minutes and 250 a day for all demo visitors together
- A dashboard with the total value, a breakdown by category and location, and the most valuable items
- Insurance report of the whole inventory, with photos and subtotals by category: print it, save it as a PDF, or download a CSV
- Sorting by price, name, date or most recently added; the choice is remembered in the browser
- Search across name, notes and location, a category filter, and grid or list views
- Sign-in is limited to 20 attempts per address every 10 minutes, and sign-up to 10 per hour (counted in memory, per server instance)
- Every API query is limited to the signed-in user's own items
- A browser-only demo mode with sample data, no account needed
- Light and dark mode: follows the device's setting, with a switch that is remembered
- A health check that queries the database; a Vercel cron job calls it every 3 days so the free Supabase database does not pause

## API

All item routes need an `Authorization: Bearer <access token>` header.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in and get tokens |
| POST | `/api/auth/refresh` | Exchange a refresh token for new tokens |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/items?search=&category=` | List the user's items |
| POST | `/api/items` | Create an item (multipart, with `photos`) |
| GET / PUT / DELETE | `/api/items/:id` | View, update or delete an item |
| DELETE | `/api/items/:id/photos/:photoId` | Remove one photo |
| POST | `/api/items/suggest` | Suggest item details from a photo (multipart, field `photo`) |
| POST | `/api/items/search` | Turn a sentence (`{ "query": "..." }`) into search filters |
| POST | `/api/demo/suggest`, `/api/demo/search` | The same AI features for demo mode, without sign-in |
| GET | `/api/health` | API and database status |

## Running locally

Requirements: Node.js 20+ and a PostgreSQL database (a free Supabase project works).

**Backend**

```bash
cd backend
npm install
cp .env.example .env    # then fill in the values
npx prisma db push      # create the tables
npm run db:seed         # optional: an account with sample items
npm run dev             # http://localhost:3000
```

**Frontend**

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev             # http://localhost:8080
```

## Tests

```bash
cd backend && npm test
cd frontend && npm test
```

The backend tests cover sign-up (including validation), sign-in, token refresh, the health check, and the item routes, including access to other users' items and upload validation, and the AI routes with their rate limits. They use a stand-in for the database, so no database is needed. The frontend tests cover the API client, sign-in and account creation, the demo inventory, the AI suggestions and the AI search. GitHub Actions runs both test suites, the frontend lint and both builds on every push to `main`.
