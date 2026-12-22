import { normalizeBooking } from "./bookingsApi";
import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web — Dispatch, backend module /api/dispatch. Every item is a booking
// plus a `dispatch` block (status, responseWindow, rejection, remindedAt),
// which stays available on `raw.dispatch`. One trip is assigned with
// bookingsApi.assignOrder (POST /bookings/:id/assign).
const PAGE_LIMIT = 100; // the backend's cap

const listQueue = async (params = {}) => {
    const response = await apiClient(`/dispatch${toQuery(params)}`);
    return {
        items: (response?.data ?? []).map(normalizeBooking),
        meta: response?.meta ?? null,
    };
};

export const dispatchApi = {
    // GET /api/dispatch?tab= — every trip of the tab (all pages) + tab counts.
    listAll: async (params = {}) => {
        const first = await listQueue({ ...params, page: 1, limit: PAGE_LIMIT });
        const pages = first.meta?.totalPages ?? 1;
        const rest = await Promise.all(
            Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
                listQueue({ ...params, page: index + 2, limit: PAGE_LIMIT }),
            ),
        );
        return {
            items: [first, ...rest].flatMap((result) => result.items),
            counts: first.meta?.counts ?? {},
        };
    },

    // POST /api/dispatch/:id/remind — asks the driver to accept or reject
    remindDriver: async (id) => {
        const response = await apiClient(`/dispatch/${id}/remind`, { method: "POST" });
        return normalizeBooking(response?.data);
    },

    // POST /api/dispatch/console — several trips, one driver & truck, all or nothing
    assignConsole: async ({ bookingIds, driverId, truckId }) => {
        const response = await apiClient("/dispatch/console", {
            method: "POST",
            body: { bookingIds, driverId: Number(driverId), truckId: Number(truckId) },
        });
        return (response?.data ?? []).map(normalizeBooking);
    },
};
