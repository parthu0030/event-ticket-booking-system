# Gather web app (frontend)

React + Vite client for the Gather event ticket booking system.

> **Status:** foundation only. Routing, layouts, reusable components, the design system and the shared API client are in place. Pages are placeholders until the authentication, events and bookings APIs are implemented. No sample data is shown.

## Requirements

- Node.js 22.12 or newer (Node 24 LTS recommended; verified on Node 25.2.1)
- The backend running on http://localhost:4000 (see [backend/README.md](../backend/README.md))

## Setup

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:5173
```

The dev server uses `strictPort`. If port 5173 is busy it stops with an error instead of moving to another port, because the API's CORS setting expects `http://localhost:5173`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Lint with Oxlint |

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:4000/api` | Base URL of the Gather API |

Vite exposes `VITE_*` variables to the browser, so never put secrets in this file.

## Project structure

```
frontend/
├── public/                 Static files (favicon)
├── src/
│   ├── assets/             Images and other imported assets
│   ├── components/         Reusable UI: Button, Container, PageHeader, EmptyState, BackLink, Navbar, Footer, ScrollToTop
│   ├── context/            React context providers (auth context is added with authentication)
│   ├── hooks/              Custom hooks (useDocumentTitle)
│   ├── layouts/            MainLayout, AuthLayout, AdminLayout
│   ├── pages/              Route-level pages (admin pages in pages/admin)
│   ├── services/           API access; api.js is the shared Axios instance
│   ├── utils/              Pure helpers (formatters and so on, added as needed)
│   ├── App.jsx             Route definitions
│   ├── main.jsx            Entry point (React root and BrowserRouter)
│   └── index.css           Tailwind import and design tokens
├── index.html
├── vite.config.js
└── .env.example
```

## Routes

| Path | Page | Intended access |
| --- | --- | --- |
| `/` | Home / Events | Public |
| `/events/:eventId` | Event details | Public |
| `/login` | Login | Public |
| `/register` | Register | Public |
| `/bookings` | My bookings | Signed-in user |
| `/profile` | Profile | Signed-in user |
| `/admin` | Admin dashboard | Admin |
| `/admin/events` | Manage events | Admin |
| `/admin/events/new` | Create event | Admin |
| `/admin/events/:eventId/edit` | Edit event | Admin |
| `*` | Not found | Public |

Route guards for signed-in and admin pages will be added together with authentication. Until then every route can be opened directly.

## Design system

Minimal and editorial: off-white canvas, black type, thin grey borders, square corners, generous whitespace and no decorative gradients or glass effects.

| Token | Value | Tailwind utilities |
| --- | --- | --- |
| Background | `#FAFAF9` | `bg-canvas` |
| Primary (text, buttons) | `#171717` | `text-ink`, `bg-ink`, `border-ink` |
| Secondary text | `#737373` | `text-muted` |
| Border | `#E5E5E5` | `border-line` (also the default border colour) |
| Font | Inter (Google Fonts), system sans-serif fallback | `font-sans` |

Tokens are defined once in `src/index.css` with Tailwind 4's `@theme`. Buttons use a black background with white text (`<Button>`), or a white secondary variant with a thin border.
