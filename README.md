# VMG Fleet Frontend

React + Vite frontend for the VMG fleet management system.

## Project structure

Screens live in `src/pages/` (feature screens get their own subfolder such as `pages/auth/` or `pages/orders/`). Shared UI lives in `src/components/` and is grouped by concern (`ui/`, `layout/`, `dashboard/`, `orders/`, `auth/`). Reusable hooks live in `src/hooks/`. The application shell is in `src/layout/`, routes in `src/routes/`, HTTP calls in `src/api/`, and global state in `src/store/slices/`.

The dashboard navigation is defined once in `src/config/navigation.js` (route, label, icon and backend permission key). The sidebar filters that config by the logged-in user's permissions, so every role gets the correct menu without duplicating markup. Routes for modules that are not integrated yet render `src/pages/ModulePlaceholder.jsx`, so no sidebar link is ever broken.

## Scripts

- `npm run dev` — start the Vite development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build locally

Set `VITE_API_BASE_URL` in a `.env.local` file to point API requests at the backend. The default is `/api`.

### Google Maps setup

The New order dialog picks pickup/destination with Google Places Autocomplete and shows a map preview (with an optional "Adjust on map" mode). Add to `.env.local`:

```
VITE_GOOGLE_MAPS_API_KEY=your-key
VITE_GOOGLE_MAPS_MAP_ID=optional-map-id
```

In Google Cloud, enable **Maps JavaScript API**, **Places API (New)** and **Geocoding API** for that key, and restrict it to your web origins. Restart `npm run dev` after changing env values. Without a key the location fields render a setup warning instead of the search box.

## Design system

All colors, radii and shadows live as Tailwind theme tokens in `src/index.css` (`@theme`). The global primary color is `#014991` and is available through classes such as `bg-primary`, `text-primary`, `border-primary`, `bg-primary-soft`, `text-ink`, `border-line`, `bg-surface`, `text-danger`, and `text-success`.

Trip/order status colors are global as well: `bg-status-review`, `bg-status-awaiting`, `bg-status-confirmed`, `bg-status-transit`, `bg-status-pod`, `bg-status-completed` (plus matching `text-` and `border-` utilities). Reuse these for status bars, badges and tables instead of hard-coding hex values.

Shared UI:
- `src/components/ui/Button.jsx` — global button component (`primary`, `secondary`, `soft`, `danger`, `ghost`; sizes `sm`, `md`, `lg`; loading state; supports `to`/`href`)
- `src/components/ui/buttonStyles.js` — reusable button class builder
- `src/components/ui/Checkbox.jsx` — custom checkbox
- `src/components/ui/Input.jsx` / `TextField.jsx` / `PasswordField.jsx` — reusable form inputs
- `src/components/ui/Alert.jsx` — error/success/info/warning alerts
- `src/components/ui/Card.jsx`, `IconButton.jsx`, `Avatar.jsx`, `StatusBadge.jsx`, `ProgressBar.jsx`, `PageHeader.jsx`
- `src/components/ui/PasswordRequirements.jsx` — live password checklist
- `src/components/auth/AuthLayout.jsx` — split-screen shell shared by the auth pages
- `src/components/ui/VmgLogo.jsx` — shared oval brand mark (auth, loader, sidebar)
- `src/hooks/usePasswordPolicy.js` — loads the backend password policy once per screen

Application shell:
- `src/components/layout/Sidebar.jsx` — fixed permission-aware sidebar (collapsible on desktop)
- `src/components/layout/MobileSidebar.jsx` — off-canvas drawer for small screens
- `src/components/layout/Topbar.jsx` — global search, date, notifications and help
- `src/components/layout/SidebarUser.jsx` — signed-in user card with account menu
- `src/layout/AppLayout.jsx` — sidebar + topbar + routed page content
- `src/store/slices/uiSlice.js` — sidebar collapsed/mobile state, persisted to `localStorage`

Feature modules:
- `src/components/orders/` — Orders tabs, filters, table and new-order dialog
- `src/components/orders/review/` — booking details, customer contact, trip price, join-a-trip suggestion and status timeline cards
- `src/pages/orders/OrdersPage.jsx` — Orders list wired to the `orders` Redux slice
- `src/pages/orders/OrderReviewPage.jsx` — full-page planner review at `/orders/:orderId` (open from Review or after creating an order)
- `src/pages/orders/OrderMatchesPage.jsx` — one-way match selection at `/orders/:orderId/matches`; pick a trip, preview the two legs, then convert the booking to two-way
- `src/components/orders/matches/` — matching trips, new-booking leg and after-conversion preview cards
- `src/utils/tripMatches.js` — demo match finder, conversion legs and conversion notes
- `src/components/settings/` — Settings tabs, team table, password policy, role editor and permission matrix
- `src/pages/settings/SettingsPage.jsx` — Settings workspace at `/settings` with `users`, `trip`, `billing`, `salary` and `notifications` tabs
- `src/pages/settings/RolesPermissionsPage.jsx` — Roles & permissions workspace at `/settings/roles`, also linked from the sidebar
- `src/hooks/useSettings.js` — loads grouped settings and saves through `PUT /api/settings` (creating missing salary/notification keys with `POST /api/settings` on first save)
- `src/components/dashboard/` — StatCard, NeedsActionCard, TripsByStatusCard, TodaysTripsCard, OpenDispatchCard, RevenueCard
- `src/store/slices/ordersSlice.js` — order list, active tab, filters, selection and pagination
- `src/data/` — demo data used until the trips/bookings APIs are connected

## Authentication

The frontend uses the VMG auth API (`/api/auth`):

- `/login` — sign in with email + password; the JWT is stored in `localStorage` when "Keep me signed in" is checked, otherwise in `sessionStorage`.
- `/forgot-password` — request a reset link by email.
- `/reset-password?token=...` — set a new password from the emailed link.
- `/change-password` — authenticated password change (requires the current password).
- `/` — protected dashboard; validates the stored token via `GET /api/auth/me` on load.

Token persistence, session bootstrap and logout live in `src/store/slices/authSlice.js` and `src/utils/authStorage.js`.

Routes are nested under one protected layout route, so authenticated pages get the sidebar and topbar automatically. `src/routes/PermissionRoute.jsx` additionally hides modules the user's role cannot access.

For local development, `vite.config.js` proxies `/api` to `http://localhost:5000`. Override the target with `VITE_API_PROXY_TARGET` (see `.env.example`).
