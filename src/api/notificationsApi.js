import { apiClient } from "./client";
import { toQuery } from "./query";

// Notifications (bell) + push devices, backend module: notification.routes.js
// and device.routes.js. Every user only ever sees their own notifications.
// Backend responses are { success, message, data, meta? }.
const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

// GET /api/notifications?page=&limit=&unread=true
// Items: { id, type, title, body, data, link, read, readAt, createdAt }.
// meta carries total/page/limit/totalPages plus `unread` (badge count).
export async function listNotifications({ page = 1, limit = 10, unread } = {}) {
    const response = await apiClient(`/notifications${toQuery({ page, limit, unread })}`);
    return {
        items: response?.data ?? [],
        meta: response?.meta ?? null,
    };
}

// GET /api/notifications/unread-count -> { unread }
export function getUnreadCount() {
    return request("/notifications/unread-count");
}

// PATCH /api/notifications/:id/read
export function markNotificationRead(id) {
    return request(`/notifications/${id}/read`, { method: "PATCH" });
}

// PATCH /api/notifications/read-all -> { updated }
export function markAllNotificationsRead() {
    return request("/notifications/read-all", { method: "PATCH" });
}

// POST /api/devices — this browser's Firebase push token.
export function registerDevice(token) {
    return request("/devices", { method: "POST", body: { token, platform: "WEB" } });
}

// DELETE /api/devices/:token — on logout, so this browser stops getting pushes.
export function removeDevice(token) {
    return request(`/devices/${encodeURIComponent(token)}`, { method: "DELETE" });
}
