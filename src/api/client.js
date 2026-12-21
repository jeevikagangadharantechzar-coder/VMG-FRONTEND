import { getStoredToken } from "../utils/authStorage";

export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ?? "/api"
).replace(/\/$/, "");

export class ApiError extends Error {
    constructor(message, { status, errors, cause } = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.errors = errors;
        if (cause) this.cause = cause;
    }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

const inflightGetRequests = new Map();

export async function apiClient(path, options = {}) {
    const {
        method = "GET",
        body,
        headers = {},
        auth = true,
        skipAuthRedirect = false,
        ...rest
    } = options;

    const token = auth ? getStoredToken() : null;
    const hasBody = body !== undefined;

    const dedupeKey =
        method === "GET" &&
            !hasBody &&
            Object.keys(headers).length === 0 &&
            Object.keys(rest).length === 0
            ? `${method} ${path} ${token ?? ""}`
            : null;
    if (dedupeKey && inflightGetRequests.has(dedupeKey)) {
        return inflightGetRequests.get(dedupeKey);
    }

    const requestPromise = (async () => {
        let response;
        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                ...rest,
                method,
                headers: {
                    ...(hasBody ? { "Content-Type": "application/json" } : {}),
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    ...headers,
                },
                ...(hasBody
                    ? { body: typeof body === "string" ? body : JSON.stringify(body) }
                    : {}),
            });
        } catch (error) {
            throw new ApiError(
                "Cannot reach the server. Check your connection and try again.",
                { cause: error },
            );
        }

        const payload =
            response.status === 204 ? null : await response.json().catch(() => null);

        if (!response.ok) {
            if (response.status === 401 && !skipAuthRedirect) unauthorizedHandler?.();
            throw new ApiError(
                payload?.message || `Request failed with status ${response.status}`,
                { status: response.status, errors: payload?.errors },
            );
        }

        return payload;
    })();

    if (dedupeKey) {
        inflightGetRequests.set(dedupeKey, requestPromise);
        const cleanup = () => {
            if (inflightGetRequests.get(dedupeKey) === requestPromise) {
                inflightGetRequests.delete(dedupeKey);
            }
        };
        requestPromise.then(cleanup, cleanup);
    }

    return requestPromise;
}