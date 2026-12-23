import { apiClient } from "./client";

const unwrap = (response) => response?.data ?? null;

export const notificationsApi = {
    // GET /api/notifications/summary -> { unread, pendingCustomers?, pendingBookings?, firebaseConfigured }
    getSummary: async () => unwrap(await apiClient("/notifications/summary")),

    // GET /api/notifications?limit=20 -> newest first
    list: async ({ limit = 20, unreadOnly = false } = {}) => {
        const response = await apiClient(
            `/notifications?limit=${limit}${unreadOnly ? "&unread=true" : ""}`,
        );
        return response?.data ?? [];
    },

    markRead: async (id) => unwrap(await apiClient(`/notifications/${id}/read`, { method: "PATCH" })),

    markAllRead: async () => unwrap(await apiClient("/notifications/read-all", { method: "PATCH" })),
};

export async function registerDevice(token) {
    return unwrap(await apiClient("/devices", { method: "POST", body: { token, platform: "WEB" } }));
}

export async function removeDevice(token) {
    return unwrap(await apiClient(`/devices/${encodeURIComponent(token)}`, { method: "DELETE" }));
}
