import { getTabCountsFromApi, ORDER_TABS } from "../data/ordersData";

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
    priced: "info",
    assigned: "success",
    accepted: "info",
    in_transit: "warning",
    delivered: "warning",
    completed: "success",
    cancelled: "danger",
    rejected: "danger",
};

// 12 t · Pallet · 1 way · 2 men
export function formatOrderLoad(order) {
    return [order.weight, order.goodsType, order.tripType, `${order.men} men`]
        .filter(Boolean)
        .join(" · ");
}

// Order-level trip types (dispatch has its own one-way/two-way/console ids).
// Single source so "Console" cannot be missing from one dropdown only.
export const ORDER_TRIP_TYPE_OPTIONS = [
    { value: "1 way", label: "1 way" },
    { value: "2 way", label: "2 way" },
    { value: "Console", label: "Console" },
];

function stopLabel(stop) {
    return stop?.label || stop?.name || stop?.address || "";
}

function getOrderStops(order, listKey, singleKey, scalarLabel, scalarAddress) {
    if (!order) return [];

    const stops =
        Array.isArray(order[listKey]) && order[listKey].length > 0
            ? order[listKey]
            : order[singleKey]
              ? [order[singleKey]]
              : [];

    if (stops.length === 0) {
        return scalarLabel
            ? [{ label: scalarLabel, address: scalarAddress ?? scalarLabel }]
            : [];
    }

    // from/to stays authoritative for a single-stop route (the review screen
    // edits it as plain text). With several stops, `to` is the LAST drop-off
    // (the route endpoint), so it must not overwrite the first drop-off label.
    return stops.map((stop, index) =>
        stops.length === 1 && index === 0 && scalarLabel
            ? { ...stop, label: scalarLabel }
            : stop,
    );
}

// All booked pickup stops, falling back to the legacy single pickup/from.
export function getOrderPickups(order) {
    return getOrderStops(order, "pickups", "pickup", order?.from, order?.pickupAddress);
}

// All booked drop stops, falling back to the legacy single destination/to.
export function getOrderDestinations(order) {
    return getOrderStops(
        order,
        "destinations",
        "destination",
        order?.to,
        order?.destinationAddress,
    );
}

// "Taiping, Ipoh" — every stop, for tooltips and CSV export.
export function formatStopsList(stops) {
    const labels = (stops ?? []).map(stopLabel).filter(Boolean);
    return labels.length > 0 ? labels.join(", ") : "—";
}

// "Taiping" / "Taiping +2 more" — compact form for the orders table route.
export function formatStopSummary(stops) {
    const labels = (stops ?? []).map(stopLabel).filter(Boolean);
    if (labels.length === 0) return "—";
    return labels.length > 1 ? `${labels[0]} +${labels.length - 1} more` : labels[0];
}

// Taiping +1 more → Shah Alam
export function formatOrderRoute(order) {
    return `${formatStopSummary(getOrderPickups(order))} → ${formatStopSummary(getOrderDestinations(order))}`;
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
    // 0 workers is valid (no manpower charge) — `Number(order.men) || 1`
    // would turn 0 into 1 and add a phantom RM 80 to the total.
    const parsedMen = Number(order.men);
    const men = Number.isFinite(parsedMen) && parsedMen > 0 ? parsedMen : 0;
    const baseRate = order.quote?.baseRate ?? Math.round((weight * 118) / 10) * 10;
    const manpowerRate = order.quote?.manpowerRate ?? 80;
    const tollEstimate = order.quote?.tollEstimate ?? 90;
    const tollSurcharge = order.quote?.tollSurcharge ?? 180;
    const computedTotal = baseRate + men * manpowerRate + tollEstimate + tollSurcharge;
    const savedPrice = Number(order.price);

    return {
        distanceKm: order.distanceKm ?? Math.round(weight * 22.33),
        baseRate,
        men,
        manpowerRate,
        manpowerTotal: men * manpowerRate,
        tollEstimate,
        tollSurcharge,
        total: savedPrice > 0 ? savedPrice : computedTotal,
    };
}

function parseQuoteOverride(value) {
    if (value === undefined || value === null) return undefined;
    const number = Number.parseFloat(String(value).replace(/[^\d.]/g, ""));
    return Number.isFinite(number) ? number : 0;
}

// Planner-entered overrides for the quote lines. Undefined/absent keys keep
// the automatic value, so changing weight or manpower still updates untouched
// lines while manually declared amounts stay as entered.
export function applyQuoteOverrides(quote, overrides = {}) {
    const pick = (key, fallback) => {
        const value = parseQuoteOverride(overrides?.[key]);
        return value === undefined ? fallback : value;
    };

    const baseRate = pick("baseRate", quote.baseRate);
    const distanceKm = pick("distanceKm", quote.distanceKm);
    const manpowerTotal = pick("manpowerTotal", quote.manpowerTotal);
    const tollEstimate = pick("tollEstimate", quote.tollEstimate);
    const tollSurcharge = pick("tollSurcharge", quote.tollSurcharge);

    return {
        ...quote,
        baseRate,
        distanceKm,
        manpowerTotal,
        tollEstimate,
        tollSurcharge,
        total: baseRate + manpowerTotal + tollEstimate + tollSurcharge,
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

// Progress timeline for the review sidebar. Real bookings carry the
// backend `progress` steps (done/current/upcoming) computed from the
// booking status + history; the legacy local derivation remains only as
// a fallback for orders without one.
export function getOrderTimeline(order) {
    if (Array.isArray(order.progress) && order.progress.length > 0) {
        return order.progress.map((step) => ({
            id: step.key,
            label: step.title,
            detail: step.description,
            done: step.state === "done",
            current: step.state === "current",
        }));
    }

    const isPriced = order.status === "priced" || order.status === "assigned";
    const isAssigned = order.status === "assigned";

    return [
        {
            id: "received",
            label: "Trip received",
            detail: `${formatDateTime(order.createdAt ?? order.pickupAt)} · ${order.source === "App" ? "customer app" : "planner desk"}`,
            done: true,
        },
        {
            id: "priced",
            label: "Price updated",
            detail: isPriced ? `${formatCurrency(getOrderQuote(order).total)} · price confirmed` : "Pending",
            done: isPriced,
        },
        {
            id: "assigned",
            label: "Assign driver & truck",
            detail: isAssigned ? "Driver and truck assigned" : "Next step in Dispatch",
            done: isAssigned,
            current: !isAssigned,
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

// One-way orders that could be paired with the order under review: same city
// or state on either end, still open, and picked up within two days of this
// trip.
const CITY_STATE = {
    taiping: "perak",
    ipoh: "perak",
    "shah alam": "selangor",
    klang: "selangor",
    "port klang": "selangor",
    rawang: "selangor",
    penang: "penang",
    prai: "penang",
    kulim: "kedah",
    melaka: "melaka",
    nilai: "negeri sembilan",
    seremban: "negeri sembilan",
    kuantan: "pahang",
    "johor bahru": "johor",
};

function routeRegion(city) {
    const key = String(city ?? "").trim().toLowerCase();
    return CITY_STATE[key] ?? key;
}

export function getJoinableTrips(orders, order, limit = 2) {
    if (!order || order.tripType !== "1 way") return [];

    const pickupAt = new Date(order.pickupAt).getTime();
    const windowMs = 2 * 24 * 60 * 60 * 1000;
    const regions = new Set(
        [...getOrderPickups(order), ...getOrderDestinations(order)].map((stop) =>
            routeRegion(stopLabel(stop)),
        ),
    );

    return orders
        .filter((candidate) => {
            if (candidate.id === order.id) return false;
            if (candidate.tripType !== "1 way") return false;
            if (candidate.status === "rejected" || candidate.status === "cancelled") {
                return false;
            }

            const sameRoute = [
                ...getOrderPickups(candidate),
                ...getOrderDestinations(candidate),
            ].some((stop) => regions.has(routeRegion(stopLabel(stop))));
            if (!sameRoute) return false;

            const candidateAt = new Date(candidate.pickupAt).getTime();
            if (Number.isNaN(candidateAt) || Number.isNaN(pickupAt)) return true;
            return Math.abs(candidateAt - pickupAt) <= windowMs;
        })
        .sort((a, b) => {
            const first = Math.abs(new Date(a.pickupAt).getTime() - pickupAt);
            const second = Math.abs(new Date(b.pickupAt).getTime() - pickupAt);
            return first - second;
        })
        .slice(0, limit);
}

// Filter a normalized order list by tab/search/filters. The orders page
// filters server-side (O1); this remains for small local subsets (matches).
export function filterOrders(orders, { tab, search, filters }) {
    const term = search.trim().toLowerCase();
    const tabEntry = ORDER_TABS.find((entry) => entry.id === tab);

    return orders.filter((order) => {
        if (tabEntry?.statuses?.length && !tabEntry.statuses.includes(order.apiStatus)) {
            return false;
        }
        if (!isInPickupRange(order.pickupAt, filters.pickupDate)) return false;
        if (
            filters.customer !== "all" &&
            String(order.customerId) !== String(filters.customer) &&
            order.customer !== filters.customer
        ) {
            return false;
        }
        if (filters.tripType && filters.tripType !== "all" && order.tripType !== filters.tripType) {
            return false;
        }
        if (filters.goodsType && filters.goodsType !== "all" && order.goodsType !== filters.goodsType) {
            return false;
        }

        if (!term) return true;

        return [
            order.id,
            order.customer,
            order.from,
            order.to,
            ...getOrderPickups(order).flatMap((stop) => [stopLabel(stop), stop.address]),
            ...getOrderDestinations(order).flatMap((stop) => [
                stopLabel(stop),
                stop.address,
            ]),
            order.source,
            order.goodsType,
            order.tripType,
        ]
            .join(" ")
            .toLowerCase()
            .includes(term);
    });
}

// Counts shown in the tab bar, from the O1 `meta.counts` map.
export function getOrderTabCounts(apiCounts) {
    return getTabCountsFromApi(apiCounts);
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
export function downloadOrdersCsv(orders, filename = "vmg-trips.csv") {
    const header = [
        "Trip",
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
        formatStopsList(getOrderPickups(order)),
        formatStopsList(getOrderDestinations(order)),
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
