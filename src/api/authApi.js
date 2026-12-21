import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const authApi = {
    // POST /api/auth/login
    login: ({ email, password }) =>
        request("/auth/login", {
            method: "POST",
            body: { email, password },
            auth: false,
            skipAuthRedirect: true,
        }),

    // GET /api/auth/me
    getMe: () => request("/auth/me"),

    // PUT /api/auth/me -> updated profile
    updateProfile: (payload) =>
        request("/auth/me", { method: "PUT", body: payload }),

    // PUT /api/auth/change-password -> { token, tokenType, expiresIn }
    changePassword: ({ currentPassword, newPassword, confirmPassword }) =>
        request("/auth/change-password", {
            method: "PUT",
            body: { currentPassword, newPassword, confirmPassword },
        }),

    // POST /api/auth/forgot-password
    forgotPassword: ({ email }) =>
        request("/auth/forgot-password", {
            method: "POST",
            body: { email },
            auth: false,
            skipAuthRedirect: true,
        }),

    // POST /api/auth/reset-password
    resetPassword: ({ token, newPassword, confirmPassword }) =>
        request("/auth/reset-password", {
            method: "POST",
            body: { token, newPassword, confirmPassword },
            auth: false,
            skipAuthRedirect: true,
        }),

    // POST /api/auth/logout (JWTs are stateless; the client drops the token)
    logout: () => request("/auth/logout", { method: "POST" }),
};
