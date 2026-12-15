// Orders screen constants, backed by the bookings API (see
// src/api/bookingsApi.js). Each tab maps to one or more backend statuses
// (O1 `status=` accepts a comma list); badge counts come from the list
// response's `meta.counts` (per backend status), summed per tab.

export const ORDER_TABS = [
    { id: "new", label: "New", statuses: ["PENDING_REVIEW"] },
    { id: "priced", label: "Priced", statuses: ["CONFIRMED"] },
    { id: "assigned", label: "Assigned", statuses: ["ASSIGNED"] },
    { id: "in_transit", label: "In transit", statuses: ["ACCEPTED", "IN_TRANSIT"] },
    { id: "completed", label: "Completed", statuses: ["DELIVERED", "COMPLETED"] },
    { id: "rejected", label: "Rejected / cancelled", statuses: ["REJECTED", "CANCELLED"] },
    { id: "all", label: "All", statuses: [] },
];

// Comma-joined backend status param for a tab ("" for All -> param omitted).
export function tabStatusParam(tabId) {
    const tab = ORDER_TABS.find((entry) => entry.id === tabId);
    return tab?.statuses?.length ? tab.statuses.join(",") : "";
}

// Tab badge counts from the O1 `meta.counts` map (backend status -> count,
// plus an `ALL` total the backend includes).
export function getTabCountsFromApi(apiCounts) {
    const counts = {};
    ORDER_TABS.forEach((tab) => {
        counts[tab.id] =
            tab.id === "all"
                ? (apiCounts?.ALL ?? 0)
                : tab.statuses.reduce((sum, status) => sum + (apiCounts?.[status] ?? 0), 0);
    });
    return counts;
}

export const ORDER_STATUS_LABELS = {
    new: "New",
    priced: "Priced",
    assigned: "Assigned",
    accepted: "Accepted",
    in_transit: "In transit",
    delivered: "Awaiting POD",
    completed: "Completed",
    cancelled: "Cancelled",
    rejected: "Rejected",
};

export const ORDER_SOURCE_LABELS = {
    App: "App",
    Planner: "Planner",
};
