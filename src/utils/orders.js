import { ORDER_TABS } from "../data/ordersData";

const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
});

const TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
});

const CURRENCY_FORMAT = new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
});

export const ORDER_STATUS_TONES = {
    new: "primary",
    under_review: "warning",
    priced: "info",
    assigned: "success",
    driver_rejected: "danger",
    rejected: "danger",
};

// 12 t · Pallet · 1 way · 2 men
export function formatOrderLoad(order) {
    return [order.weight, order.goodsType, order.tripType, `${order.men} men`]
        .filter(Boolean)
        .join(" · ");
}

// 8 Dec, 9:00 AM

export function formatPickup(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    return `${DAY_FORMAT.format(date)}, ${TIME_FORMAT.format(date)}`;
}

// 4 Dec 2026, 10:24 AM
export function formatDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "—";
    return DATE_TIME_FORMAT.format(date).replace(/\b(am|pm)\b/i, (value) =>
        value.toUpperCase(),
    );
}

// RM 1,850.00
export function formatCurrency(value) {
    const number = Number(value);
    return Number.isFinite(number) ? CURRENCY_FORMAT.format(number) : "—";
}

// ISO timestamp -> value accepted by <input type="datetime-local">. 
export function toDateTimeLocal(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

//  Pricing shown on the planner review screen. Demo figures are derived from
//  the load when an order has no explicit quote; a saved `price` wins.

export function getOrderQuote(order) {
    const weight = Number.parseFloat(order.weight) || 0;
    const men = Number(order.men) || 1;
    const baseRate = order.quote?.baseRate ?? Math.round((weight * 118) / 10) * 10;
    const manpowerRate = order.quote?.manpowerRate ?? 80;
    const tollEstimate = order.quote?.tollEstimate ?? 90;
    const tollSurcharge = order.quote?.tollSurcharge ?? 180;
    const computedTotal = baseRate + men * manpowerRate + tollEstimate + tollSurcharge;
    const savedPrice = Number(order.price);

    return {
        distanceKm: order.distanceKm ?? Math.round(weight * 22.33),
        baseRate,
        manpowerRate,
        manpowerTotal: men * manpowerRate,
        tollEstimate,
        tollSurcharge,
        total: savedPrice > 0 ? savedPrice : computedTotal,
    };
}

//  Primary customer contact shown on the review screen. 
export function getOrderContact(order) {
    return {
        name: order.contact?.name ?? "Operations desk",
        role: "Primary operation contact",
        phone: order.contact?.phone ?? "",
        email: order.contact?.email ?? "",
    };
}

// Progress timeline for the review sidebar. 
export function getOrderTimeline(order) {
    const quote = getOrderQuote(order);
    const isPriced = order.status === "priced" || order.status === "assigned";
    const isAssigned = order.status === "assigned";
    const received = order.createdAt ?? order.pickupAt;

    return [
        {
            id: "received",
            label: "Order received",
            detail: `${formatDateTime(received)} · ${order.source === "App" ? "customer app" : "planner desk"
                }`,
            done: true,
        },
        {
            id: "verified",
            label: "Data keyed & verified",
            detail:
                order.status === "new"
                    ? "Pending verification"
                    : "Verified with the customer",
            done: order.status !== "new",
        },
        {
            id: "priced",
            label: "Price updated",
            detail: isPriced ? `${formatCurrency(quote.total)} · price confirmed` : "Pending",
            done: isPriced,
        },
        {
            id: "assigned",
            label: "Assign driver & truck",
            detail: isAssigned ? "Driver and truck assigned" : "Next step",
            done: isAssigned,
            current: !isAssigned,
        },
        {
            id: "driver",
            label: "Driver confirmation",
            detail: isAssigned
                ? "Waiting for the driver to accept"
                : "Within a few hours (3 h) of assignment",
            done: false,
        },
    ];
}

function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}

function isInPickupRange(isoString, range) {
    if (!range || range === "all") return true;

    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return false;

    const today = startOfDay(new Date());

    if (range === "today") {
        return date >= today && date < new Date(today.getTime() + 24 * 60 * 60 * 1000);
    }

    if (range === "this-week") {
        const offset = (today.getDay() + 6) % 7;
        const weekStart = new Date(today);
        weekStart.setDate(weekStart.getDate() - offset);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);
        return date >= weekStart && date < weekEnd;
    }

    if (range === "this-month") {
        return (
            date.getFullYear() === today.getFullYear() &&
            date.getMonth() === today.getMonth()
        );
    }
    return true;
}

// Filter the order list by the active tab, search term and toolbar filters. 
export function filterOrders(orders, { tab, search, filters }) {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
        if (tab !== "all" && order.status !== tab) return false;
        if (!isInPickupRange(order.pickupAt, filters.pickupDate)) return false;
        if (filters.customer !== "all" && order.customer !== filters.customer) {
            return false;
        }
        if (filters.tripType !== "all" && order.tripType !== filters.tripType) {
            return false;
        }
        if (filters.goodsType !== "all" && order.goodsType !== filters.goodsType) {
            return false;
        }

        if (!term) return true;

        return [
            order.id,
            order.customer,
            order.from,
            order.to,
            order.source,
            order.goodsType,
            order.tripType,
        ]
            .join(" ")
            .toLowerCase()
            .includes(term);
    });
}

// Counts shown in the tab bar. 
export function getOrderTabCounts(orders) {
    return ORDER_TABS.reduce(
        (counts, tab) => {
            counts[tab.id] =
                tab.id === "all"
                    ? orders.length
                    : orders.filter((order) => order.status === tab.id).length;
            return counts;
        },
        { all: orders.length },
    );
}

// Unique customer names for the toolbar dropdown. 
export function getCustomerOptions(orders) {
    return [...new Set(orders.map((order) => order.customer))].sort((a, b) =>
        a.localeCompare(b),
    );
}

function escapeCsv(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// Download the current order view as a CSV file.
export function downloadOrdersCsv(orders, filename = "vmg-orders.csv") {
    const header = [
        "Order",
        "Customer",
        "Pickup",
        "From",
        "To",
        "Load",
        "Source",
        "Status",
    ];

    const rows = orders.map((order) => [
        order.id,
        order.customer,
        formatPickup(order.pickupAt),
        order.from,
        order.to,
        formatOrderLoad(order),
        order.source,
        order.status,
    ]);

    const csv = [header, ...rows]
        .map((row) => row.map(escapeCsv).join(","))
        .join("\r\n");

    const blob = new Blob([`\uFEFF${csv}`], {
        type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
