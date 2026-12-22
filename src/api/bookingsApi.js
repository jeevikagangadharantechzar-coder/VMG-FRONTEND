import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web — Trips (planner), backend module: Bookings (/api/bookings).
// The backend renamed this section from "Orders" to "Trips" (commit
// "change from order to trip rename"); the HTTP paths stayed /bookings.
// Postman section "E. BOOKING › 2. Admin web - Trips (planner)":
//   O1 list, O2 get, O3 create, O4 edit, O5 confirm, O6 assign, O7 reject
//   (+ O8 cancel, O9 complete from the "Finish" section). Function names
//   keep the *Order wording the pages already use.
// Backend responses are { success, message, data, meta? } — unwrap `data`
// here (same pattern as customersApi.js) so pages receive the payload directly.
const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

/* ---------- Backend <-> frontend vocabularies ---------- */

// Backend booking statuses -> the UI status vocabulary the orders screens
// already render (tabs, badges, timeline). The raw backend status is kept
// on `apiStatus` so actions can be gated on the real workflow state.
export const BOOKING_STATUS_TO_UI = {
    PENDING_REVIEW: "new",
    CONFIRMED: "priced",
    ASSIGNED: "assigned",
    ACCEPTED: "accepted",
    IN_TRANSIT: "in_transit",
    DELIVERED: "delivered",
    COMPLETED: "completed",
    CANCELLED: "cancelled",
    REJECTED: "rejected",
};

// UI trip types (dropdowns) <-> backend codes validated against the
// `trip.trip_types` setting (ONE_WAY | TWO_WAY | CONSOLE).
export const TRIP_TYPE_TO_CODE = {
    "1 way": "ONE_WAY",
    "2 way": "TWO_WAY",
    Console: "CONSOLE",
};
export const CODE_TO_TRIP_TYPE = Object.fromEntries(
    Object.entries(TRIP_TYPE_TO_CODE).map(([label, code]) => [code, label]),
);

// Goods types: backend codes (setting `trip.goods_types`) <-> UI labels.
export const GOODS_TYPE_TO_CODE = {
    Loose: "LOOSE",
    Pallet: "PALLET",
    Bag: "BAG",
};
export const CODE_TO_GOODS_TYPE = Object.fromEntries(
    Object.entries(GOODS_TYPE_TO_CODE).map(([label, code]) => [code, label]),
);

const titleCase = (value = "") =>
    String(value)
        .toLowerCase()
        .replace(/(^|[\s_])\w/g, (m) => m.toUpperCase())
        .replace(/_/g, " ");

/* ---------- Response shaping ---------- */

// One backend stop -> the stop shape the orders UI renders (label/address
// for the table + review) while keeping the structured fields the PUT
// payload is rebuilt from.
function normalizeStop(stop) {
    const place = [stop.locationName, stop.address].filter(Boolean).join(", ");
    const cityState = [stop.city, stop.state]
        .filter(Boolean)
        .map(titleCase)
        .join(", ");
    // Prefer the place/business name the user picked: Photon's `city` can be
    // a taluk (e.g. Peraiyur / Samathuvapuram) that looks like a wrong place.
    const titleCityState = [stop.locationName || stop.city, stop.state]
        .filter(Boolean)
        .map(titleCase)
        .join(", ");
    return {
        ...stop,
        label:
            titleCityState ||
            cityState ||
            stop.label ||
            stop.locationName ||
            stop.address ||
            "",
        name: stop.locationName ?? "",
        address: place || stop.address || "",
        lat: stop.latitude,
        lng: stop.longitude,
    };
}

function toDisplayStops(routes, key) {
    return (routes ?? []).flatMap((route) => (route[key] ?? []).map(normalizeStop));
}

function joinAddress(stop) {
    if (!stop) return "";
    return [
        stop.locationName,
        stop.address,
        [stop.postalCode, stop.city].filter(Boolean).join(" "),
        stop.state,
    ]
        .filter(Boolean)
        .join(", ");
}

// Map one backend booking (list item or detail) onto the shape the orders
// screens were built against, keeping the raw booking alongside (`raw`) for
// payload rebuilding and status gating.
export function normalizeBooking(booking) {
    if (!booking) return null;

    const routes = booking.routes ?? [];
    const pickups = toDisplayStops(routes, "pickups");
    const destinations = toDisplayStops(routes, "dropoffs");
    const firstPickup = routes[0]?.pickups?.[0];
    const lastRoute = routes[routes.length - 1];
    const lastDropoff = lastRoute?.dropoffs?.[lastRoute.dropoffs.length - 1];
    const tonnage = booking.load?.tonnage ?? null;
    const price = booking.pricing?.price ?? null;

    return {
        // UI identity: bookingCode is what planners quote (e.g. TRP-00042);
        // the numeric backend id drives every API call and route param.
        id: booking.bookingCode ?? String(booking.id),
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        status: BOOKING_STATUS_TO_UI[booking.status] ?? booking.status?.toLowerCase(),
        apiStatus: booking.status,
        statusLabel: booking.statusLabel,
        source: booking.source === "CUSTOMER_APP" ? "App" : "Planner",
        apiSource: booking.source,
        customer: booking.customer?.displayName ?? "",
        customerId: booking.customer?.id ?? null,
        customerCode: booking.customer?.customerCode ?? null,
        pickupAt: booking.loadingAt,
        createdAt: booking.dates?.createdAt ?? null,
        from: booking.from?.title ?? pickups[0]?.label ?? "",
        to: booking.to?.title ?? destinations[destinations.length - 1]?.label ?? "",
        pickupAddress: joinAddress(firstPickup),
        destinationAddress: joinAddress(lastDropoff),
        weight: tonnage == null ? "" : `${tonnage} t`,
        tonnage,
        goodsType:
            CODE_TO_GOODS_TYPE[booking.load?.goodsType] ??
            titleCase(booking.load?.goodsType ?? ""),
        goodsTypeCode: booking.load?.goodsType ?? null,
        tripType: CODE_TO_TRIP_TYPE[booking.tripType] ?? booking.tripTypeLabel ?? "",
        tripTypeCode: booking.tripType ?? null,
        men: booking.load?.manpower ?? 0,
        notes: booking.notes ?? "",
        price: price ?? undefined,
        priceConfirmed: Boolean(booking.dates?.confirmedAt),
        plannerNote: booking.pricing?.plannerNote ?? "",
        billing: booking.billing ?? null,
        driver: booking.driver ?? null,
        truckNo: booking.truckNo ?? "",
        // Trucks master record the trip is assigned to ({ id, truckNo, type,
        // capacityTonnes }); truckId drives a reassign without a lookup.
        truck: booking.truck ?? null,
        truckId: booking.truck?.id ?? null,
        truckType: booking.truck?.type ?? null,
        truckCapacityTonnes: booking.truck?.capacityTonnes ?? null,
        cancelReason: booking.cancelReason ?? null,
        rejectionReason: booking.rejectionReason ?? null,
        counts: booking.counts ?? null,
        pickups,
        destinations,
        pickup: pickups[0] ?? null,
        destination: destinations[0] ?? null,
        contact: {
            name: booking.customer?.displayName ?? "",
            phone: booking.customer?.phone ?? "",
            email: "",
        },
        // Raw backend routes (structured stops) — the O4 edit payload is
        // rebuilt from these so extra stops survive a planner edit intact.
        routes,
        progress: booking.progress ?? null,
        timeline: booking.timeline ?? null,
        dates: booking.dates ?? null,
        raw: booking,
    };
}

/* ---------- Request payloads ---------- */

// LocationPicker stop -> backend stop. The backend needs either a
// savedLocationId or address + city + state, so empty fields are omitted
// (the API then answers with a precise validation error).
export function toStopPayload(stop) {
    const payload = {};
    const fields = {
        locationName: stop.locationName ?? stop.name,
        address: stop.address,
        city: stop.city,
        state: stop.state,
        postalCode: stop.postalCode,
        latitude: stop.latitude ?? stop.lat,
        longitude: stop.longitude ?? stop.lng,
        contactName: stop.contactName,
        contactPhone: stop.contactPhone,
    };
    Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") payload[key] = value;
    });
    return payload;
}

// Shared body for O3 (create) and O4 (edit): { loadingAt, routes, load, notes }.
export function toBookingBody({ loadingAt, routes, tonnage, goodsType, manpower, notes }) {
    return {
        loadingAt:
            loadingAt instanceof Date ? loadingAt.toISOString() : loadingAt,
        routes: routes.map((route) => ({
            pickups: route.pickups.map(toStopPayload),
            dropoffs: route.dropoffs.map(toStopPayload),
        })),
        load: {
            tonnage: Number(tonnage),
            goodsType: GOODS_TYPE_TO_CODE[goodsType] ?? goodsType,
            manpower: Number(manpower) || 0,
        },
        notes: notes?.trim() ? notes.trim() : null,
    };
}

/* ---------- Endpoints (O1–O9) ---------- */

export const bookingsApi = {
    // O1: GET /api/bookings?status=&customerId=&driverId=&source=&from=&to=&search=&page=&limit=
    // `status` accepts a comma list (e.g. "ACCEPTED,IN_TRANSIT"). meta carries
    // total/page/limit/totalPages plus `counts` per backend status (tab badges).
    listOrders: async ({
        page = 1,
        limit = 10,
        search,
        status,
        customerId,
        driverId,
        source,
        from,
        to,
        sortBy,
        sortOrder,
    } = {}) => {
        const response = await apiClient(
            `/bookings${toQuery({ page, limit, search, status, customerId, driverId, source, from, to, sortBy, sortOrder })}`,
        );
        return {
            items: (response?.data ?? []).map(normalizeBooking),
            meta: response?.meta ?? null,
        };
    },

    // O2: GET /api/bookings/:id (detail incl. routes + timeline)
    getOrder: async (id) =>
        normalizeBooking(await request(`/bookings/${id}`)),

    // O3: POST /api/bookings — new order for an (ACTIVE) customer.
    // `payload` is built with toBookingBody() plus customerId; send tripType +
    // price together to create it straight away as CONFIRMED.
    createOrder: (payload) =>
        request("/bookings", { method: "POST", body: payload }).then(normalizeBooking),

    // O4: PUT /api/bookings/:id — planner edit (routes/load/schedule/notes).
    updateOrder: (id, payload) =>
        request(`/bookings/${id}`, { method: "PUT", body: payload }).then(normalizeBooking),

    // O5: POST /api/bookings/:id/confirm — price + trip type (permission trips.convert)
    confirmOrder: (id, { tripType, price, plannerNote }) =>
        request(`/bookings/${id}/confirm`, {
            method: "POST",
            body: {
                tripType: TRIP_TYPE_TO_CODE[tripType] ?? tripType,
                price: Number(price),
                ...(plannerNote?.trim() ? { plannerNote: plannerNote.trim() } : {}),
            },
        }).then(normalizeBooking),

    // O6: POST /api/bookings/:id/assign — driver & truck (permission trips.assign)
    // The truck now comes from the Trucks master list: send `truckId`
    // (preferred). `truckNo` is still accepted as a fallback, but the number
    // must belong to an existing ACTIVE truck large enough for the load —
    // the backend answers "Truck not found. Add it under Trucks first"
    // otherwise. At least one of truckId / truckNo is required.
    assignOrder: (id, { driverId, truckId, truckNo, tripType }) => {
        const body = { driverId: Number(driverId), ...(tripType ? { tripType } : {}) };
        if (truckId != null && truckId !== "") {
            body.truckId = Number(truckId);
        } else if (truckNo) {
            body.truckNo = String(truckNo).trim().toUpperCase();
        }
        return request(`/bookings/${id}/assign`, {
            method: "POST",
            body,
        }).then(normalizeBooking);
    },

    // O7: POST /api/bookings/:id/reject — reason required (min 3 chars)
    rejectOrder: (id, reason) =>
        request(`/bookings/${id}/reject`, {
            method: "POST",
            body: { reason },
        }).then(normalizeBooking),

    // O8: POST /api/bookings/:id/cancel — admin cancel, reason required
    cancelOrder: (id, reason) =>
        request(`/bookings/${id}/cancel`, {
            method: "POST",
            body: { reason },
        }).then(normalizeBooking),

    // O9: POST /api/bookings/:id/complete — close a delivered trip (POD checked)
    completeOrder: (id, note) =>
        request(`/bookings/${id}/complete`, {
            method: "POST",
            body: note?.trim() ? { note: note.trim() } : {},
        }).then(normalizeBooking),
};
