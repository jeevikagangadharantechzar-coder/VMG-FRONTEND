import { apiClient } from "./client";

// Notifications (bell) + push devices, backend: notification.routes.js and device.routes.js.
// Every user only ever sees their own notifications.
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

// POST /api/devices — this browser's Firebase push token (desktop popups, src/utils/webPush.js).
export async function registerDevice(token) {
    return unwrap(await apiClient("/devices", { method: "POST", body: { token, platform: "WEB" } }));
}

// DELETE /api/devices/:token — on logout, so this browser stops getting pushes.
export async function removeDevice(token) {
    return unwrap(await apiClient(`/devices/${encodeURIComponent(token)}`, { method: "DELETE" }));
}
