import { formatPickup } from "./orders";

// Dispatch queue rows come from GET /api/dispatch: a booking plus its
// `dispatch` block. The backend works out the queue status, the driver's
// response window and the last decline.

function pad2(value) {
    return String(value).padStart(2, "0");
}

// Minutes -> "45 m" or "1 h 20 m" (design wording).
export function formatMinutes(value) {
    const total = Math.max(0, Math.round(value));
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return hours > 0 ? `${hours} h ${pad2(minutes)} m` : `${minutes} m`;
}

function toWindow(responseWindow) {
    if (responseWindow.expired) {
        return { label: "Response window passed", tone: "danger", progress: 100 };
    }
    const { remainingMinutes, hours } = responseWindow;
    return {
        label: `${formatMinutes(remainingMinutes)} left`,
        tone: remainingMinutes <= 60 ? "warning" : "primary",
        progress: Math.min(100, Math.max(0, Math.round(100 - (remainingMinutes / (hours * 60)) * 100))),
    };
}

function confirmedTimeLabel(acceptedAt) {
    if (!acceptedAt) return "Driver confirmed";
    // formatPickup -> "8 Dec, 9:00 AM"; the queue shows "Confirmed 9:00 AM".
    const time = formatPickup(acceptedAt).split(", ").pop();
    return time ? `Confirmed ${time}` : "Driver confirmed";
}

// One dispatchApi item -> one DispatchTable row.
export function toDispatchTrip(booking) {
    const dispatch = booking.raw.dispatch;
    const driverName = booking.driver?.name ?? "";
    const truck = booking.truckNo ?? "";

    const status = dispatch.status;
    let tabs;
    let window;
    let confirmedNote = null;
    let rejection = null;
    let driver;
    let truckNote;

    if (status === "confirmed") {
        tabs = ["confirmed", "all"];
        window = { label: "Truck & driver sent to customer", tone: "success", progress: 100 };
        confirmedNote = confirmedTimeLabel(booking.dates?.acceptedAt);
        driver = driverName;
        truckNote = truck;
    } else if (status === "awaiting") {
        tabs = ["awaiting", "all"];
        window = toWindow(dispatch.responseWindow);
        driver = driverName || "Driver assigned";
        truckNote = truck || "Truck assigned";
    } else if (status === "rejected") {
        const { driverName: by, reason, afterMinutes } = dispatch.rejection;
        const after = afterMinutes == null ? "" : formatMinutes(afterMinutes);
        tabs = ["awaiting", "rejected", "all"];
        window = {
            label: after ? `Rejected at ${after}` : "Rejected by driver",
            tone: "danger",
            progress: 100,
        };
        rejection = { by, reason, after };
        driver = by;
        truckNote = "Returned to assignment";
    } else {
        // CONFIRMED with no driver yet — priced on Trips, waiting for
        // assignment here in Dispatch. This is the queue's main job.
        tabs = ["awaiting", "all"];
        window = { label: "Not assigned yet", tone: "primary", progress: 0 };
        driver = "Not assigned";
        truckNote = "Waiting for driver & truck";
    }

    return {
        // Real booking identity: bookingId drives the assign API call, the
        // booking code (TRP-…) is the display id. There is no separate
        // order code for a real booking, so orderId mirrors the code and
        // the table hides the duplicate line.
        bookingId: booking.bookingId,
        apiStatus: booking.apiStatus,
        id: booking.id,
        orderId: booking.id,
        customer: booking.customer,
        from: booking.from,
        to: booking.to,
        pickup: formatPickup(booking.pickupAt),
        cargo: [booking.weight, booking.goodsType].filter(Boolean).join(" · ") || "—",
        driver,
        driverId: booking.driver?.id ?? null,
        truck,
        truckId: booking.truckId ?? booking.truck?.id ?? null,
        truckType: booking.truckType ?? booking.truck?.type ?? null,
        tonnage: booking.tonnage ?? null,
        tripTypeCode: booking.tripTypeCode,
        stops: booking.counts?.stops ?? 2,
        remindedAt: dispatch.remindedAt,
        truckNote,
        status,
        window,
        confirmedNote,
        rejection,
        tabs,
    };
}

// One enriched driver user (driversApi list item, with booking-derived
// `availability`) -> one AssignTripDrawer driver option. Only "available"
// drivers can be picked; on-trip and POD-pending drivers stay visible but
// disabled, matching the drawer design (and the backend POD block).
export function toDispatchDriverOption(driver) {
    // Planner assign list (GET /drivers): the backend already applied the
    // assign rules — `canAssign` false means an inactive account or a POD
    // still pending, with the reason in `blockedReason`.
    if (driver.canAssign !== undefined) {
        if (driver.canAssign) {
            const detail =
                [
                    driver.openTrips ? `${driver.openTrips} open trip${driver.openTrips === 1 ? "" : "s"}` : null,
                    driver.phone,
                ]
                    .filter(Boolean)
                    .join(" · ") || "Available now";
            return {
                id: driver.id,
                name: driver.name,
                detail,
                status: "available",
                badge: { label: "Available", tone: "success" },
            };
        }
        const podBlocked = (driver.awaitingPod ?? 0) > 0;
        return {
            id: driver.id,
            name: driver.name,
            detail: driver.blockedReason ?? (podBlocked ? "POD pending · approval needed" : "Account not active"),
            status: podBlocked ? "pod-pending" : "offline",
            badge: podBlocked
                ? { label: "POD pending", tone: "danger" }
                : { label: "Unavailable", tone: "neutral" },
        };
    }

    const currentTripCode = driver.currentTrip?.bookingCode;
    const pendingPodCode = driver.pendingPodTrip?.bookingCode;

    let status;
    let detail;
    let badge;

    if (driver.availability === "on_trip") {
        status = "on-trip";
        badge = { label: "On trip", tone: "primary" };
        detail = currentTripCode
            ? `On trip ${currentTripCode}${driver.truckNo ? ` · ${driver.truckNo}` : ""}`
            : "On trip";
    } else if (driver.availability === "pod_pending") {
        status = "pod-pending";
        badge = { label: "POD pending", tone: "danger" };
        detail = pendingPodCode
            ? `POD pending for ${pendingPodCode} · approval needed`
            : "POD pending · approval needed";
    } else if (driver.availability === "available") {
        status = "available";
        badge = { label: "Available", tone: "success" };
        detail =
            [
                driver.tripsThisMonth != null ? `${driver.tripsThisMonth} trips this month` : null,
                driver.phone,
            ]
                .filter(Boolean)
                .join(" · ") || "Available now";
    } else {
        status = "offline";
        badge = { label: "Offline", tone: "neutral" };
        detail = "Account not active";
    }

    return { id: driver.id, name: driver.name, detail, status, badge };
}

// Trash-free type labels: BOX_TRUCK -> "Box truck".
function truckTypeLabel(type) {
    if (!type) return "truck";
    return String(type)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/(^|[\s])\w/g, (m) => m.toUpperCase());
}

// One Trucks master record (GET /trucks item) -> one AssignTripDrawer truck
// option. `value` stays the truck number the drawer radios are keyed on,
// `truckId` is what POST /bookings/:id/assign now prefers. Only ACTIVE
// trucks are assignable; a truck already on an open trip stays selectable
// only for a reassign of that same trip (the drawer keeps the trip's
// current truck), matching the backend's capacity/status checks.
export function toDispatchTruckOption(truck) {
    const capacity = truck.capacityTonnes != null ? `${truck.capacityTonnes} t` : null;
    const notes = [];
    if (capacity) notes.push(`Capacity ${capacity}`);
    if (truck.openTrips) notes.push(`On ${truck.openTrips} open trip${truck.openTrips === 1 ? "" : "s"}`);
    if (truck.roadTaxExpired) notes.push("Road tax expired");
    if (truck.insuranceExpired) notes.push("Insurance expired");

    return {
        id: truck.id,
        truckId: truck.id,
        value: truck.truckNo,
        title: `${truck.truckNo} · ${capacity ?? ""} ${truckTypeLabel(truck.type)}`.trim(),
        detail:
            truck.status && truck.status !== "ACTIVE"
                ? `${truck.statusLabel ?? truck.status}${notes.length ? ` · ${notes.join(" · ")}` : ""}`
                : notes.join(" · ") || "Available",
        size: capacity ? `${capacity.replace(/\s*t$/, "")}-ton` : "",
        capacityTonnes: truck.capacityTonnes ?? null,
        type: truck.type ?? null,
        status: truck.status ?? null,
        available: truck.status === "ACTIVE",
    };
}
