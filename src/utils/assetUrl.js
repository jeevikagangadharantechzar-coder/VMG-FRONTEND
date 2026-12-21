const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "");

export function resolveAssetUrl(url) {
    if (!url || typeof url !== "string") return url ?? null;
    if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
    if (!url.startsWith("/")) return url;
    if (/^https?:\/\//i.test(API_BASE_URL)) {
        return `${new URL(API_BASE_URL).origin}${url}`;
    }
    return url;
}
