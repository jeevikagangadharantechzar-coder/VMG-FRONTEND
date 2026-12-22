// Helpers for the Live tracking page.

/** The trip with this position, if it is newer than the one it has (phones may send old points late). */
export function withPosition(trip, position) {
    if (!position) return trip;
    const current = trip.position?.recordedAt;
    if (current && new Date(position.recordedAt) <= new Date(current)) return trip;
    return { ...trip, position };
}

export function lastSeen(position, now) {
    if (!position) return "Waiting for the first location";
    const minutes = Math.max(0, Math.floor((now - new Date(position.recordedAt)) / 60_000));
    if (minutes < 1) return "Seen just now";
    if (minutes < 60) return `Seen ${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? `Seen ${hours} h ago` : `Seen ${Math.floor(hours / 24)} d ago`;
}

/** Pickups and drop-offs that have a map position. */
export function mapStops(trip) {
    return (trip?.routes ?? [])
        .flatMap((route) => [
            ...route.pickups.map((stop) => ({ ...stop, kind: "Pickup" })),
            ...route.dropoffs.map((stop) => ({ ...stop, kind: "Drop-off" })),
        ])
        .filter((stop) => stop.latitude != null && stop.longitude != null);
}

export const toLatLng = (point) => [Number(point.latitude), Number(point.longitude)];
