// Mirrors the backend's requireStaff guard (src/middlewares/auth.middleware.js):
// the admin web panel is for VMG staff only (super_admin, admin, planner,
// finance, management, or any custom staff role). Customer and driver
// accounts belong to the mobile apps, so they must never sign in here —
// even though the shared POST /auth/login happily issues them a token.
export const WEB_PANEL_BLOCKED_ROLE_SLUGS = ["customer", "driver"];

export const WEB_PANEL_ACCESS_MESSAGE =
    "This account cannot sign in to the admin web panel. Customer and driver accounts must use the VMG mobile app.";

export function canAccessWebPanel(user) {
    if (!user) return false;

    // Backend blocks any login linked to a customer account. The login
    // payload has no customerId — customer logins carry a `customer`
    // summary instead — so check both shapes.
    if (user.customerId || user.customer) return false;

    const slug = user.role?.slug?.trim().toLowerCase();
    if (!slug) return false;

    return !WEB_PANEL_BLOCKED_ROLE_SLUGS.includes(slug);
}
