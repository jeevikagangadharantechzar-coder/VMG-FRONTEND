// Driver list tabs are operational (derived from bookings on the backend:
// available / on trip / POD pending), matching the reference page. The
// account status (ACTIVE/INACTIVE/BLOCKED) still lives on the user record
// and is shown in the detail view; inactive/blocked drivers appear under
// "All" with their account status as the pill.
export const DRIVER_TABS = [
    { id: "all", label: "All", availability: undefined },
    { id: "available", label: "Available", availability: "available" },
    { id: "on_trip", label: "On trip", availability: "on_trip" },
    { id: "pod_pending", label: "POD pending", availability: "pod_pending" },
];

export const DRIVER_STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
    { value: "BLOCKED", label: "Blocked" },
];

export const DRIVER_STATUS_LABELS = {
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    BLOCKED: "Blocked",
};

export const DRIVER_STATUS_TONES = {
    ACTIVE: "success",
    INACTIVE: "neutral",
    BLOCKED: "danger",
};

export const DRIVER_AVAILABILITY_LABELS = {
    available: "Available",
    on_trip: "On trip",
    pod_pending: "POD pending",
    offline: "Offline",
};

export const DRIVER_AVAILABILITY_TONES = {
    available: "success",
    on_trip: "primary",
    pod_pending: "danger",
    offline: "neutral",
};

/**
 * Pill shown in the STATUS column: open-trip state wins (a driver mid-trip
 * or awaiting POD is still on trip / POD pending even if the account was
 * later deactivated), then the account status, then "Available" for an
 * active driver with no open trip. Rows from the plain /users list (no
 * `availability`) fall back to the account status.
 */
export function getDriverDisplayStatus(driver) {
    if (!driver) return null;
    if (driver.availability === "pod_pending" || driver.availability === "on_trip") {
        return {
            key: driver.availability,
            label: DRIVER_AVAILABILITY_LABELS[driver.availability],
            tone: DRIVER_AVAILABILITY_TONES[driver.availability],
        };
    }
    if (driver.status === "INACTIVE" || driver.status === "BLOCKED") {
        return {
            key: driver.status.toLowerCase(),
            label: DRIVER_STATUS_LABELS[driver.status],
            tone: DRIVER_STATUS_TONES[driver.status],
        };
    }
    if (driver.availability === "available") {
        return {
            key: "available",
            label: DRIVER_AVAILABILITY_LABELS.available,
            tone: DRIVER_AVAILABILITY_TONES.available,
        };
    }
    return {
        key: (driver.status ?? "").toLowerCase(),
        label: DRIVER_STATUS_LABELS[driver.status] ?? driver.status ?? "—",
        tone: DRIVER_STATUS_TONES[driver.status] ?? "neutral",
    };
}

/** Minutes -> "41 min" / "1 h 52 m" / "2 h" (reference column format). */
export function formatPodDuration(minutes) {
    const total = Number(minutes);
    if (!Number.isFinite(total)) return "—";
    const rounded = Math.round(total);
    if (rounded < 60) return `${rounded} min`;
    const hours = Math.floor(rounded / 60);
    const rest = rounded % 60;
    return rest ? `${hours} h ${rest} m` : `${hours} h`;
}

/** Current month label for the "Trips · DEC" column header. */
export function currentMonthLabel() {
    return new Date()
        .toLocaleString("en-US", { month: "short" })
        .toUpperCase();
}

const PHONE_PATTERN = /^[+0-9\s-]{6,20}$/;

export function isValidDriverPhone(value) {
    const phone = String(value ?? "").trim();
    return phone === "" || PHONE_PATTERN.test(phone);
}

/**
 * Table toggle for PATCH /users/:id/status: an active driver is
 * deactivated; an inactive/blocked driver is activated again. Setting
 * BLOCKED lives in the edit form (PUT) instead.
 */
export function getDriverStatusToggle(driver) {
    if (!driver?.status) return null;
    return driver.status === "ACTIVE"
        ? { nextStatus: "INACTIVE", label: "Deactivate", isDeactivate: true }
        : { nextStatus: "ACTIVE", label: "Activate", isDeactivate: false };
}
