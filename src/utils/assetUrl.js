// The backend stores uploaded-file URLs as server-relative paths
// ("/uploads/customers/<file>.jpg", served statically by Express) and the
// API returns them verbatim. Used bare as an <img src> on the frontend
// origin, that requests e.g. http://localhost:5173/uploads/... — the Vite
// dev server has no such file, hence the broken-image icon.
//
// Mirrors the API base resolution in src/api/client.js: when the API base
// is an absolute URL, uploads live on that origin; with the relative "/api"
// base they are served by the dev proxy / same-origin deployment.
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ?? "/api"
).replace(/\/$/, "");

/** Resolve a backend asset path ("/uploads/...") for use in <img src>. */
export function resolveAssetUrl(url) {
    if (!url || typeof url !== "string") return url ?? null;
    if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
    if (!url.startsWith("/")) return url;
    if (/^https?:\/\//i.test(API_BASE_URL)) {
        return `${new URL(API_BASE_URL).origin}${url}`;
    }
    return url;
}
