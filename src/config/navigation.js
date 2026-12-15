import {
    Banknote,
    ClipboardCheck,
    ClipboardList,
    LayoutDashboard,
    RadioTower,
    ReceiptText,
    Route,
    Settings,
    ShieldCheck,
    Ticket,
    Truck,
    UserRound,
    Users,
    Wallet,
} from "lucide-react";

export const NAV_SECTIONS = [
    {
        id: "overview",
        label: "Overview",
        items: [
            {
                to: "/",
                label: "Dashboard",
                icon: LayoutDashboard,
                permission: "dashboard.view",
                end: true,
            },
        ],
    },
    {
        id: "operations",
        label: "Operations",
        items: [
            {
                to: "/orders",
                label: "Orders",
                icon: ClipboardList,
                permission: "bookings.view",
                badge: 15,
                description:
                    "Bookings requests from the customer app and orders keyed in by planners.",
            },
            {
                to: "/dispatch",
                label: "Dispatch",
                icon: Route,
                permission: "trips.view",
                badge: 16,
                description: "Assign drivers and trucks to confirmed trips.",
            },
            {
                to: "/tracking",
                label: "Live tracking",
                icon: RadioTower,
                permission: "trips.track",
                badge: 2,
                description: "Follow trucks on the map in real time.",
            },
            {
                to: "/pods",
                label: "POD review",
                icon: ClipboardCheck,
                permission: "pods.view",
                badge: 4,
                description: "Verify proof of delivery documents.",
            },
            {
                to: "/tickets",
                label: "Tickets",
                icon: Ticket,
                permission: "tickets.view",
                badge: 12,
                description: "Track support tickets and resolve issues.",
            },
        ],
    },
    {
        id: "finance",
        label: "Finance",
        items: [
            {
                to: "/billing",
                label: "Billing",
                icon: ReceiptText,
                permission: "invoices.view",
                badge: 6,
                description: "Raise invoices and send them to customers.",
            },
            {
                to: "/invoices",
                label: "Invoices & payments",
                icon: Wallet,
                permission: "payments.view",
                badge: 11,
                description: "Record customer payments and outstanding dues.",
            },
            {
                to: "/salaries",
                label: "Driver salary",
                icon: Banknote,
                permission: "salaries.view",
                description:
                    "Review driver pay batches generated from trip and salary rules.",
            },
        ],
    },
    {
        id: "masters",
        label: "Master data",
        items: [
            {
                to: "/customers",
                label: "Customers",
                icon: Users,
                permission: "customers.view",
                badge: 1,
                description: "Manage customer accounts and contacts.",
            },
            {
                to: "/drivers",
                label: "Drivers",
                icon: UserRound,
                // Drivers are users with the driver role; the /users API
                // behind this page gates on users.view (user.routes.js).
                permission: "users.view",
                description: "Manage driver profiles and availability.",
            },
            {
                to: "/trucks",
                label: "Trucks",
                icon: Truck,
                permission: "vehicles.view",
                description: "Manage trucks, maintenance and documents.",
            },
        ],
    },
    {
        id: "system",
        label: "System",
        items: [
            {
                to: "/settings",
                label: "Settings",
                icon: Settings,
                permission: "settings.view",
                // Exact match only: "/settings/roles" is a separate menu
                // item, so Settings must not stay active on that route.
                end: true,
                description: "Company profile, security and billing settings.",
            },
            {
                to: "/settings/roles",
                label: "Roles & permissions",
                icon: ShieldCheck,
                permission: "roles.view",
                description: "Define roles and control what each team can access.",
            },
        ],
    },
];

//  Flat list of every navigable item
export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

// Super admins receive ["*"] from the API, regular users a key list
export function hasPermission(user, permission) {
    if (!permission) return true;
    if (!user) return false;
    if (user.isSuperAdmin) return true;

    const permissions = user.permissions ?? [];
    return permissions.includes("*") || permissions.includes(permission);
}

//  Sections with only the items this user is allowed to see. 
export function getVisibleSections(user, badgeOverrides = {}) {
    return NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items
            .filter((item) => hasPermission(user, item.permission))
            .map((item) =>
                badgeOverrides[item.to] === undefined
                    ? item
                    : { ...item, badge: badgeOverrides[item.to] },
            ),
    })).filter((section) => section.items.length > 0);
}
