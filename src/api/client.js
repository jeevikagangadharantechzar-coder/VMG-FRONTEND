import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL = (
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

// Allows the app shell to react to an expired/invalid session (e.g. redirect to login)
export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

// Thin fetch wrapper for the VMG API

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
}