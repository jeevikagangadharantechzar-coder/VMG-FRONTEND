export const DRIVER_TABS = [
    { id: "all", label: "All drivers", status: undefined },
    { id: "active", label: "Active", status: "ACTIVE" },
    { id: "inactive", label: "Inactive", status: "INACTIVE" },
    { id: "blocked", label: "Blocked", status: "BLOCKED" },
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
