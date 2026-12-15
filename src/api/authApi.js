import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// POST /api/auth/login 
export function login({ email, password }) {
    return request("/auth/login", {
        method: "POST",
        body: { email, password },
        auth: false,
        skipAuthRedirect: true,
    });
}

// GET /api/auth/me 
export function getMe() {
    return request("/auth/me");
}

//  PUT /api/auth/me -> updated profile */
export function updateProfile(payload) {
    return request("/auth/me", { method: "PUT", body: payload });
}

// PUT /api/auth/change-password -> { token, tokenType, expiresIn } 
export function changePassword({ currentPassword, newPassword, confirmPassword }) {
    return request("/auth/change-password", {
        method: "PUT",
        body: { currentPassword, newPassword, confirmPassword },
    });
}

//  POST /api/auth/forgot-password

export function forgotPassword({ email }) {
    return request("/auth/forgot-password", {
        method: "POST",
        body: { email },
        auth: false,
        skipAuthRedirect: true,
    });
}

// POST /api/auth/reset-password 
export function resetPassword({ token, newPassword, confirmPassword }) {
    return request("/auth/reset-password", {
        method: "POST",
        body: { token, newPassword, confirmPassword },
        auth: false,
        skipAuthRedirect: true,
    });
}

// POST /api/auth/logout (JWTs are stateless; the client drops the token) 
export function logout() {
    return request("/auth/logout", { method: "POST" });
}
