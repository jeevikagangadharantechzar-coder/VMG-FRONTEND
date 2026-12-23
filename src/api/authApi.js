import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

export const authApi = {
    login: ({ email, password }) =>
        request("/auth/login", {
            method: "POST",
            body: { email, password },
            auth: false,
            skipAuthRedirect: true,
        }),

    getMe: () => request("/auth/me"),

    updateProfile: (payload) =>
        request("/auth/me", { method: "PUT", body: payload }),

    changePassword: ({ currentPassword, newPassword, confirmPassword }) =>
        request("/auth/change-password", {
            method: "PUT",
            body: { currentPassword, newPassword, confirmPassword },
        }),

    forgotPassword: ({ email }) =>
        request("/auth/forgot-password", {
            method: "POST",
            body: { email },
            auth: false,
            skipAuthRedirect: true,
        }),

    resetPassword: ({ token, newPassword, confirmPassword }) =>
        request("/auth/reset-password", {
            method: "POST",
            body: { token, newPassword, confirmPassword },
            auth: false,
            skipAuthRedirect: true,
        }),

    logout: () => request("/auth/logout", { method: "POST" }),
};
