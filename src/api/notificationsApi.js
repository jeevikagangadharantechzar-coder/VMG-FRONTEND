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

    // PATCH /api/notifications/:id/read
    markRead: async (id) => unwrap(await apiClient(`/notifications/${id}/read`, { method: "PATCH" })),

    // PATCH /api/notifications/read-all
    markAllRead: async () => unwrap(await apiClient("/notifications/read-all", { method: "PATCH" })),
};
