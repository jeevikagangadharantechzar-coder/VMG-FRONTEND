import { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
    MAPS_DEFAULT_CENTER,
    MAPS_DEFAULT_ZOOM,
    MAP_ATTRIBUTION,
    MAP_TILES_URL,
} from "../../config/location";
import { lastSeen, mapStops, toLatLng } from "../../utils/tracking";

const COLORS = { live: "#014991", offline: "#6e6e73", pickup: "#15803d", dropoff: "#dc2626" };

function truckIcon(position, selected) {
    const color = position.isLive ? COLORS.live : COLORS.offline;
    const size = selected ? 42 : 34;
    return L.divIcon({
        className: "vmg-truck-marker",
        html: `<svg width="${size}" height="${size}" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="17" cy="17" r="15.5" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
            <path d="M8 12h10v9H8zM18 15h4l3 3v3h-7z" fill="#ffffff"/>
            <circle cx="12" cy="22" r="2" fill="#ffffff" stroke="${color}"/>
            <circle cx="21" cy="22" r="2" fill="#ffffff" stroke="${color}"/>
        </svg>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
}

function stopIcon(stop) {
    const color = stop.kind === "Pickup" ? COLORS.pickup : COLORS.dropoff;
    return L.divIcon({
        className: "vmg-stop-marker",
        html: `<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="9" cy="9" r="7" fill="${stop.completedAt ? color : "#ffffff"}" stroke="${color}" stroke-width="3"/>
        </svg>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
    });
}

//  Moves the map only when the user opens another trip (or on first load), so
//  live updates never pull the map away while someone is looking around.
function FitMap({ fitKey, points }) {
    const map = useMap();
    const fittedRef = useRef(null);

    useEffect(() => {
        if (!points.length || fittedRef.current === fitKey) return;
        fittedRef.current = fitKey;
        map.invalidateSize();
        map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 14 });
    }, [fitKey, map, points]);

    return null;
}

export function TrackingMap({ trips, detail, selectedId, now, onSelect }) {
    const located = trips.filter((trip) => trip.position);
    const selected = trips.find((trip) => trip.id === selectedId);
    const stops = mapStops(detail);
    const path = (detail?.path ?? []).map(toLatLng);
    const fitPoints = selectedId
        ? [...path, ...stops.map(toLatLng), ...(selected?.position ? [toLatLng(selected.position)] : [])]
        : located.map((trip) => toLatLng(trip.position));

    return (
        <MapContainer
            center={[MAPS_DEFAULT_CENTER.lat, MAPS_DEFAULT_CENTER.lng]}
            zoom={MAPS_DEFAULT_ZOOM}
            className="isolate h-full w-full"
        >
            <TileLayer url={MAP_TILES_URL} attribution={MAP_ATTRIBUTION} />
            <FitMap
                // Wait for the opened trip's stops and path before moving.
                fitKey={selectedId ?? "all"}
                points={selectedId && !detail ? [] : fitPoints}
            />

            {path.length > 1 && (
                <Polyline positions={path} pathOptions={{ color: COLORS.live, weight: 4, opacity: 0.7 }} />
            )}

            {stops.map((stop) => (
                <Marker key={`stop-${stop.id}`} position={toLatLng(stop)} icon={stopIcon(stop)}>
                    <Tooltip>
                        {stop.kind}: {stop.locationName || stop.address}
                        {stop.completedAt ? " (done)" : ""}
                    </Tooltip>
                </Marker>
            ))}

            {located.map((trip) => (
                <Marker
                    key={trip.id}
                    position={toLatLng(trip.position)}
                    icon={truckIcon(trip.position, trip.id === selectedId)}
                    title={`${trip.truckNo ?? "Truck"}, ${trip.bookingCode}`}
                    zIndexOffset={trip.id === selectedId ? 1000 : 500}
                    eventHandlers={{ click: () => onSelect(trip.id) }}
                >
                    <Tooltip direction="top" offset={[0, -16]}>
                        <strong>{trip.truckNo ?? "Truck"}</strong> · {trip.driver?.name ?? "No driver"}
                        <br />
                        {lastSeen(trip.position, now)}
                    </Tooltip>
                </Marker>
            ))}
        </MapContainer>
    );
}
