import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web — Live tracking, backend module /api/tracking. Positions:
// { latitude, longitude, speedKmh, heading, recordedAt, minutesAgo, isLive }.
export const trackingApi = {
    // GET /api/tracking — running trips, each with its latest `position` (or null)
    listRunning: async () => {
        const response = await apiClient(`/tracking${toQuery({ limit: 100 })}`);
        return { trips: response?.data ?? [], total: response?.meta?.total ?? 0 };
    },

    // GET /api/tracking/:id — one trip with its stops and the travelled `path`
    getTrip: async (id) => (await apiClient(`/tracking/${id}`))?.data ?? null,
};
