# VMG Fleet Frontend

React + Vite frontend for the VMG fleet management system.

## Project structure

Put screens directly in `src/pages/`. A screen with supporting files can keep them in a sibling folder, as in `pages/Dashboard.jsx` and `pages/dashboard/`. Keep shared UI in `src/components/`, the application shell in `src/layout/`, and all HTTP calls in `src/api/`. Reserve `context/`, `store/`, and `routes/` for providers, global state, and routing as needed.

## Scripts

- `npm run dev` — start the Vite development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
- `npm run preview` — preview the production build locally

Set `VITE_API_BASE_URL` in a `.env.local` file to point API requests at the backend. The default is `/api`.
