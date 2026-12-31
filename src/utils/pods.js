// POD review: tabs, labels and tones shared by the list and the review page.

export const POD_TABS = [
    { id: "review", label: "To review" },
    { id: "waiting", label: "Waiting for driver" },
    { id: "rejected", label: "Rejected" },
    { id: "approved", label: "Approved" },
    { id: "all", label: "All" },
];

export const POD_TAB_HINTS = {
    review: "Delivered trips with PODs waiting for your review. Oldest delivery first.",
    waiting: "Delivered trips where the driver still has to upload, or upload again, a POD.",
    rejected: "Trips with a rejected POD. The driver has been asked to upload it again.",
    approved: "Every POD approved. These trips are completed.",
    all: "Every delivered trip, and completed trips with PODs.",
};

// One drop-off's POD state (MISSING = not uploaded yet).
export const POD_STATUS = {
    MISSING: { label: "Not uploaded", tone: "neutral" },
    PENDING: { label: "Waiting for review", tone: "warning" },
    APPROVED: { label: "Approved", tone: "success" },
    REJECTED: { label: "Rejected · upload again", tone: "danger" },
};

// What the whole trip is waiting for.
export const POD_WAITING_FOR = {
    REVIEW: { label: "Needs review", tone: "warning" },
    DRIVER: { label: "Waiting for driver", tone: "neutral" },
    DONE: { label: "All approved", tone: "success" },
};

export function podErrorMessage(error, fallback) {
    return (
        error?.errors?.map((entry) => entry.message).filter(Boolean).join(" ") ||
        error?.message ||
        fallback
    );
}

// "Taiping, Perak" from the booking's from/to endpoint.
export function endpointTitle(point) {
    return point?.title ?? "—";
}

// Drop-offs of every route, in order, each with its route label.
export function dropoffsOf(trip) {
    return (trip?.routes ?? []).flatMap((route) =>
        route.dropoffs.map((stop) => ({
            ...stop,
            routeLabel: route.label,
            fullLabel: `${route.label} · ${stop.label}`,
        })),
    );
}
