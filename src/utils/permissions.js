export const MODULE_LABELS = {
    dashboard: "Dashboard",
    users: "Users",
    roles: "Roles",
    permissions: "Permissions",
    settings: "Settings",
    customers: "Customers",
    bookings: "Bookings",
    trips: "Trips",
    pods: "PODs",
    invoices: "Invoices",
    payments: "Payments",
    salaries: "Salaries",
    tickets: "Tickets",
    vehicles: "Vehicles",
    drivers: "Drivers",
    reports: "Reports",
};

const ACTION_ORDER = ["view", "create", "update", "delete", "submit", "assign", "convert", "accept", "reject", "track",
    "upload", "verify", "send", "generate", "review", "pay", "export", "resolve"];

const ACTION_LABELS = {
    view: "View",
    create: "Create",
    update: "Update",
    delete: "Delete",
    submit: "Submit",
    assign: "Assign",
    convert: "Convert",
    accept: "Accept",
    reject: "Reject",
    track: "Track",
    upload: "Upload",
    verify: "Verify",
    send: "Send",
    generate: "Generate",
    review: "Review",
    pay: "Pay",
    export: "Export",
    resolve: "Resolve",
};

export function moduleLabel(module) {
    return (
        MODULE_LABELS[module] ??
        module.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
}

export function actionLabel(action) {
    return (
        ACTION_LABELS[action] ??
        action.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
}

export function sortPermissions(permissions = []) {
    return [...permissions].sort((a, b) => {
        const indexA = ACTION_ORDER.indexOf(a.action);
        const indexB = ACTION_ORDER.indexOf(b.action);
        if (indexA !== -1 || indexB !== -1) {
            return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB);
        }
        return a.action.localeCompare(b.action);
    });
}

// super_admin -> "super-admin" preview 
export function toSlug(value) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
}
