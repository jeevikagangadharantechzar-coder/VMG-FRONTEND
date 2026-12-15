const TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
});

// "Taiping, Perak" -> "taiping" (first segment) for city comparisons.
function cityOf(placeTitle) {
    return String(placeTitle ?? "")
        .split(",")[0]
        .trim()
        .toLowerCase();
}

function timeAt(isoString) {
    const date = new Date(isoString);
    return Number.isNaN(date.getTime()) ? "—" : TIME_FORMAT.format(date);
}

// Statuses where the trip already has a truck on the road (or assigned),
// so it can take the reviewed booking as a second leg.
const JOINABLE_STATUSES = ["ASSIGNED", "ACCEPTED", "IN_TRANSIT"];

/**
 * Open one-way trips (real bookings from O1) that end at this booking's
 * pickup city, so the truck can take it as a second leg instead of
 * driving back empty. Mapped onto the shape the matches cards render.
 */
export function getTripMatches(order, candidates = []) {
    if (!order || order.tripType !== "1 way") return [];

    const pickupCity = cityOf(order.from);
    const pickupAt = new Date(order.pickupAt).getTime();

    return candidates
        .filter(
            (candidate) =>
                candidate.bookingId !== order.bookingId &&
                candidate.tripType === "1 way" &&
                JOINABLE_STATUSES.includes(candidate.apiStatus),
        )
        .map((candidate) => {
            const endsAtPickup = cityOf(candidate.to) === pickupCity;
            const candidateAt = new Date(candidate.pickupAt).getTime();
            const nearInTime =
                Number.isNaN(candidateAt) ||
                Number.isNaN(pickupAt) ||
                Math.abs(candidateAt - pickupAt) <= 2 * 24 * 60 * 60 * 1000;
            return {
                bookingId: candidate.bookingId,
                id: candidate.id,
                from: candidate.from,
                to: candidate.to,
                customer: candidate.customer,
                eta: timeAt(candidate.pickupAt),
                plate: candidate.truckNo || "Truck TBC",
                capacityLabel: candidate.weight ? `${candidate.weight} load` : "Load TBC",
                note: endsAtPickup ? "empty after drop" : "ends nearby",
                driver: candidate.driver?.name || "Driver TBC",
                tone: endsAtPickup && nearInTime ? "best" : "risk",
                pickupAt: candidate.pickupAt,
            };
        })
        .filter((trip) => trip.tone === "best" || cityOf(trip.to) === pickupCity)
        .sort(
            (a, b) =>
                Math.abs(new Date(a.pickupAt).getTime() - pickupAt) -
                Math.abs(new Date(b.pickupAt).getTime() - pickupAt),
        )
        .slice(0, 5)
        .map((trip) => ({
            bookingId: trip.bookingId,
            id: trip.id,
            from: trip.from,
            to: trip.to,
            customer: trip.customer,
            eta: trip.eta,
            plate: trip.plate,
            capacityLabel: trip.capacityLabel,
            note: trip.note,
            driver: trip.driver,
            tone: trip.tone,
        }));
}

/** Rows shown in the "After conversion" preview. */
export function getConversionLegs(order, trip) {
    if (!order || !trip) return [];

    return [
        {
            id: trip.id,
            leg: "Leg 1",
            route: `${trip.from} → ${trip.to}`,
            customer: `${trip.customer} · unchanged`,
            status: "In transit",
            tone: "info",
        },
        {
            id: trip.id,
            leg: "Leg 2",
            route: `${order.from} → ${order.to}`,
            customer: `${order.customer} · same truck`,
            status: "Driver to accept",
            tone: "warning",
        },
    ];
}

/** Explanation bullets shown under the conversion preview. */
export function getConversionNotes(order, trip) {
    if (!order || !trip) return [];

    return [
        `${trip.driver} is notified of leg 2 and must accept within 3 hours, with a reason if he rejects.`,
        `If he rejects, ${trip.id} goes back to one-way and ${order.id} returns to normal assignment.`,
        `On acceptance, ${order.customer} gets the truck and driver details. Each leg has its own photos, POD, completion and invoice.`,
    ];
}
