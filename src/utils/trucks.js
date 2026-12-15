// Trucks master data helpers. The backend status enum is
// ACTIVE | MAINTENANCE | INACTIVE (truck.constant.js); the reference page's
// "In use" / "Available" pills are an operational view of ACTIVE derived
// from openTrips (trips this truck is currently given to), the same way
// drivers derive availability from their bookings.

// Mirrors DEFAULT_TRUCK_TYPES on the backend — used until the
// `truck.types` setting loads (or when the user cannot read settings).
export const DEFAULT_TRUCK_TYPES = [
    "LORRY",
    "BOX_TRUCK",
    "CURTAIN_SIDER",
    "FLATBED",
    "TRAILER",
    "REFRIGERATED",
];

export const TRUCK_TYPE_LABELS = {
    LORRY: "Lorry",
    BOX_TRUCK: "Box truck",
    CURTAIN_SIDER: "Curtain sider",
    FLATBED: "Flatbed",
    TRAILER: "Trailer",
    REFRIGERATED: "Refrigerated",
};

/** "CURTAIN_SIDER" -> "Curtain sider"; unknown setting types prettify too. */
export function formatTruckType(type) {
    if (!type) return "—";
    const code = String(type).toUpperCase();
    if (TRUCK_TYPE_LABELS[code]) return TRUCK_TYPE_LABELS[code];
    return code
        .replace(/[_-]+/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Normalizes the `truck.types` setting (already-parsed array from the
 * grouped settings API, or a JSON string) into backend type codes.
 * Falls back to the seeded defaults when unset/unreadable.
 */
export function normalizeTruckTypes(value) {
    let parsed = value;
    if (typeof parsed === "string") {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            parsed = null;
        }
    }
    if (!Array.isArray(parsed)) return [...DEFAULT_TRUCK_TYPES];
    const codes = parsed
        .map((entry) => String(entry).trim().toUpperCase().replace(/[\s-]+/g, "_"))
        .filter(Boolean);
    return codes.length > 0 ? [...new Set(codes)] : [...DEFAULT_TRUCK_TYPES];
}

// Tabs filter by the backend status directly; counts come from
// meta.counts on the list response (keys ALL + each status).
export const TRUCK_TABS = [
    { id: "all", label: "All", status: undefined, countKey: "ALL" },
    { id: "active", label: "Active", status: "ACTIVE", countKey: "ACTIVE" },
    {
        id: "maintenance",
        label: "Maintenance",
        status: "MAINTENANCE",
        countKey: "MAINTENANCE",
    },
    { id: "inactive", label: "Inactive", status: "INACTIVE", countKey: "INACTIVE" },
];

export const TRUCK_STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "MAINTENANCE", label: "Under maintenance" },
    { value: "INACTIVE", label: "Inactive" },
];

export const TRUCK_STATUS_LABELS = {
    ACTIVE: "Active",
    MAINTENANCE: "Under maintenance",
    INACTIVE: "Inactive",
};

/**
 * Pill shown in the STATUS column (reference layout): an ACTIVE truck on
 * an open trip is "In use", an ACTIVE truck with none is "Available";
 * MAINTENANCE / INACTIVE show the backend status.
 */
export function getTruckDisplayStatus(truck) {
    if (!truck) return null;
    if (truck.status === "MAINTENANCE") {
        return { key: "maintenance", label: "Maintenance", tone: "warning" };
    }
    if (truck.status === "INACTIVE") {
        return { key: "inactive", label: "Inactive", tone: "neutral" };
    }
    if (Number(truck.openTrips ?? 0) > 0) {
        return { key: "in_use", label: "In use", tone: "primary" };
    }
    return { key: "available", label: "Available", tone: "success" };
}

/**
 * Primary status action (PATCH /trucks/:id/status, T5): an active truck
 * goes under maintenance; a maintenance/inactive truck comes back to
 * active. The status dialog still allows picking Inactive explicitly.
 */
export function getTruckStatusAction(truck) {
    if (!truck?.status) return null;
    if (truck.status === "ACTIVE") {
        return {
            nextStatus: "MAINTENANCE",
            label: "Maintenance",
            confirmLabel: "Send to maintenance",
            isMaintenance: true,
        };
    }
    return {
        nextStatus: "ACTIVE",
        label: "Activate",
        confirmLabel: truck.status === "MAINTENANCE" ? "Back to active" : "Activate",
        isMaintenance: false,
    };
}

/** 12 -> "12 t", 12.5 -> "12.5 t" (capacity arrives as a JSON number). */
export function formatCapacity(value) {
    const capacity = Number(value);
    if (!Number.isFinite(capacity)) return "—";
    return `${capacity} t`;
}

const TRUCK_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

/** "2026-11-20" -> "20 Nov 2026" (expiry dates arrive as YYYY-MM-DD). */
export function formatTruckDate(value) {
    if (!value) return "—";
    const ymd = String(value).slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
    if (!match) return ymd;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return TRUCK_DATE_FORMAT.format(date);
}

// Mirrors the backend truckNo validator: letters, numbers, spaces or -.
const TRUCK_NO_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]*$/;

export function isValidTruckNo(value) {
    const truckNo = String(value ?? "").trim();
    return truckNo.length > 0 && truckNo.length <= 20 && TRUCK_NO_PATTERN.test(truckNo);
}

/**
 * Fleet totals for the stat cards, computed from a full (unfiltered)
 * truck list. In use = ACTIVE with an open trip; Available = ACTIVE
 * with none — the split meta.counts (grouped by status) cannot give.
 */
export function summarizeTrucks(items, total) {
    const rows = items ?? [];
    const capacities = [
        ...new Set(
            rows
                .map((truck) => Number(truck.capacityTonnes))
                .filter((capacity) => Number.isFinite(capacity)),
        ),
    ].sort((a, b) => a - b);

    return {
        fleet: total ?? rows.length,
        inUse: rows.filter(
            (truck) => truck.status === "ACTIVE" && Number(truck.openTrips ?? 0) > 0,
        ).length,
        available: rows.filter(
            (truck) => truck.status === "ACTIVE" && Number(truck.openTrips ?? 0) === 0,
        ).length,
        maintenance: rows.filter((truck) => truck.status === "MAINTENANCE").length,
        inactive: rows.filter((truck) => truck.status === "INACTIVE").length,
        capacities,
    };
}

/** "10 t, 14 t and 20 t lorries" for the Fleet card note. */
export function capacitiesNote(capacities) {
    if (!capacities || capacities.length === 0) return "No trucks yet";
    const labels = capacities.map((capacity) => `${capacity} t`);
    const joined =
        labels.length === 1
            ? labels[0]
            : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
    return `${joined} lorries`;
}
