import { apiClient } from "./client";
import { toQuery } from "./query";

const unwrap = (response) => response?.data ?? null;

async function request(path, options) {
    return unwrap(await apiClient(path, options));
}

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

export const TRIP_TYPE_TO_CODE = {
    "1 way": "ONE_WAY",
    "2 way": "TWO_WAY",
    Console: "CONSOLE",
};
export const CODE_TO_TRIP_TYPE = Object.fromEntries(
    Object.entries(TRIP_TYPE_TO_CODE).map(([label, code]) => [code, label]),
);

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

function normalizeStop(stop) {
    const place = [stop.locationName, stop.address].filter(Boolean).join(", ");
    const cityState = [stop.city, stop.state]
        .filter(Boolean)
        .map(titleCase)
        .join(", ");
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
        routes,
        progress: booking.progress ?? null,
        timeline: booking.timeline ?? null,
        dates: booking.dates ?? null,
        raw: booking,
    };
}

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

export const bookingsApi = {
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

    getOrder: async (id) =>
        normalizeBooking(await request(`/bookings/${id}`)),

    createOrder: (payload) =>
        request("/bookings", { method: "POST", body: payload }).then(normalizeBooking),

    updateOrder: (id, payload) =>
        request(`/bookings/${id}`, { method: "PUT", body: payload }).then(normalizeBooking),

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
    assignOrder: (id, { driverId, truckId, truckNo }) => {
        const body = { driverId: Number(driverId) };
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

    rejectOrder: (id, reason) =>
        request(`/bookings/${id}/reject`, {
            method: "POST",
            body: { reason },
        }).then(normalizeBooking),

    cancelOrder: (id, reason) =>
        request(`/bookings/${id}/cancel`, {
            method: "POST",
            body: { reason },
        }).then(normalizeBooking),

    completeOrder: (id, note) =>
        request(`/bookings/${id}/complete`, {
            method: "POST",
            body: note?.trim() ? { note: note.trim() } : {},
        }).then(normalizeBooking),
};
