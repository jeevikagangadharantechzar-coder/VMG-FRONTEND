import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web: POD review, backend module /api/pods.
// A list item is a booking plus a `pod` summary:
//   { dropoffs, missing, pending, approved, rejected, allApproved,
//     waitingFor: "REVIEW" | "DRIVER" | "DONE", label: "1 of 2 approved", lastUploadAt }
// The detail is the booking with `podStatus` + `pod` on every drop-off,
// plus `podSummary` and `canReview` (true while the trip is DELIVERED).
export const podsApi = {
    // GET /api/pods?tab=review|waiting|rejected|approved|all&search=&page=&limit=
    list: async (params = {}) => {
        const response = await apiClient(`/pods${toQuery(params)}`);
        return {
            items: response?.data ?? [],
            meta: response?.meta ?? null,
        };
    },

    // GET /api/pods/:id
    get: async (id) => (await apiClient(`/pods/${id}`))?.data ?? null,

    // POST /api/pods/:id/stops/:stopId/approve -> the updated trip
    approve: async (id, stopId) =>
        (await apiClient(`/pods/${id}/stops/${stopId}/approve`, { method: "POST" })),

    // POST /api/pods/:id/approve -> every POD waiting for review
    approveAll: async (id) => (await apiClient(`/pods/${id}/approve`, { method: "POST" })),

    // POST /api/pods/:id/stops/:stopId/reject { reason }
    reject: async (id, stopId, reason) =>
        (await apiClient(`/pods/${id}/stops/${stopId}/reject`, {
            method: "POST",
            body: { reason },
        })),
};
