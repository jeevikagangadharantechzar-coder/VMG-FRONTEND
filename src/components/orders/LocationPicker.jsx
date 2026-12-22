import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Check, Loader2, LocateFixed, MapPin, Maximize2, Search, X } from "lucide-react";
import "leaflet/dist/leaflet.css";
import {
    MAPS_DEFAULT_CENTER,
    MAPS_DEFAULT_ZOOM,
    MAP_ATTRIBUTION,
    MAP_TILES_URL,
    PHOTON_BBOX,
    PHOTON_LANG,
    PHOTON_URL,
    PIN_ZOOM,
} from "../../config/location";
import { cn } from "../../utils/cn";

/**
 *  Search-first location field: Photon autocomplete + a Leaflet/OpenStreetMap
 *  preview, with an optional "Adjust on map" mode for correcting the pin.
 *
 *  Value shape sent to the store/API:
 *    { placeId, name, address, label, lat, lng }
 *
 *  - `address` is the formatted postal address (what the driver reads).
 *  - `label`   is the locality (e.g. "Taiping") used in the route column.
 *  - `name`    is the business/warehouse name when OpenStreetMap knows one.
 */

const SEARCH_MIN_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 500;

function pinIcon(color) {
    return L.divIcon({
        className: "vmg-map-pin",
        html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M14 1C7.4 1 2 6.4 2 13c0 8.6 10.2 20.4 11.1 21.4a1.2 1.2 0 0 0 1.8 0C15.8 33.4 26 21.6 26 13 26 6.4 20.6 1 14 1Z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
            <circle cx="14" cy="13" r="4.5" fill="#ffffff"/>
        </svg>`,
        iconSize: [28, 36],
        iconAnchor: [14, 34],
    });
}

function formatAddress(properties) {
    const street = [properties.housenumber, properties.street]
        .filter(Boolean)
        .join(" ");
    const cityLine = [properties.postcode, properties.city]
        .filter(Boolean)
        .join(" ");
    const district =
        properties.district && properties.district !== properties.city
            ? properties.district
            : "";

    const parts = [street, cityLine, district, properties.state, properties.country]
        .filter(Boolean)
        .map((part) => String(part).trim());

    return [...new Set(parts)].join(", ");
}

function stopFromFeature(feature) {
    const coordinates = feature?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

    const [lng, lat] = coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const properties = feature.properties ?? {};
    const address = formatAddress(properties);
    const name = properties.name ?? "";

    // Photon returns no `city` when the feature IS the place (e.g. the
    // Dindigul county boundary: name + state only), so for city/county
    // features the name itself is the city. Checking this before the
    // county fallback also avoids wrong cities (Shah Alam -> Petaling).
    const isPlaceFeature =
        ["city", "town", "village", "county", "district"].includes(properties.type) ||
        ["city", "town", "village"].includes(properties.osm_value);
    const city =
        properties.city ||
        (isPlaceFeature ? name : "") ||
        properties.district ||
        properties.county ||
        "";
    // KL / Putrajaya / Labuan often come back with a city but no state.
    const state =
        properties.state ||
        (["KUALA LUMPUR", "PUTRAJAYA", "LABUAN"].includes(city.toUpperCase())
            ? city
            : "");

    return {
        placeId:
            properties.osm_type && properties.osm_id
                ? `${String(properties.osm_type)[0].toUpperCase()}${properties.osm_id}`
                : null,
        name,
        address: address || name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        label: city || properties.state || name || "Pinned location",
        // Structured fields the bookings API requires (address + city +
        // state per stop). Photon returns them separately from the
        // formatted address, so keep them on the stop value.
        city,
        state,
        postalCode: properties.postcode || "",
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
    };
}

async function readFeatures(response) {
    if (!response.ok) throw new Error(`Photon lookup failed (${response.status})`);
    const data = await response.json();
    return Array.isArray(data?.features) ? data.features : [];
}

async function searchPlaces(query, signal) {
    const params = new URLSearchParams({
        q: query,
        limit: "6",
        lang: PHOTON_LANG,
        bbox: PHOTON_BBOX,
    });

    const features = await readFeatures(
        await fetch(`${PHOTON_URL}/api?${params}`, { signal }),
    );

    return features
        .map((feature) => {
            const stop = stopFromFeature(feature);
            if (!stop) return null;
            return {
                ...stop,
                key: `${stop.placeId ?? `${stop.lat},${stop.lng}`}-${stop.address}`,
            };
        })
        .filter(Boolean);
}

async function reverseGeocodePoint(lat, lng, signal) {
    const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lng),
        lang: PHOTON_LANG,
        limit: "1",
    });

    const features = await readFeatures(
        await fetch(`${PHOTON_URL}/reverse?${params}`, { signal }),
    );

    return stopFromFeature(features[0]);
}

function MapClickHandler({ enabled, onPick }) {
    useMapEvents({
        click(event) {
            if (enabled) onPick(event.latlng.lat, event.latlng.lng);
        },
    });
    return null;
}

function MapFollower({ lat, lng }) {
    const map = useMap();

    useEffect(() => {
        if (lat == null || lng == null) return;
        map.flyTo([lat, lng], Math.max(map.getZoom(), PIN_ZOOM), { duration: 0.5 });
    }, [lat, lng, map]);

    return null;
}

//  The full-view map mounts inside an overlay that is already on screen;
//  nudge Leaflet once after mount so tiles fill the larger container.
function MapSizeFixer() {
    const map = useMap();

    useEffect(() => {
        const timer = setTimeout(() => map.invalidateSize(), 100);
        return () => clearTimeout(timer);
    }, [map]);

    return null;
}

export function LocationPicker({
    id,
    label,
    placeholder = "Search warehouse, company, street or landmark",
    value,
    onChange,
    error,
    hint,
    accent = "#014991",
}) {
    const [query, setQuery] = useState(value?.address ?? "");
    const [suggestions, setSuggestions] = useState([]);
    const [open, setOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const [resolving, setResolving] = useState(false);
    const [adjusting, setAdjusting] = useState(false);
    const [mapOnly, setMapOnly] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [locating, setLocating] = useState(false);
    const [lookupError, setLookupError] = useState("");

    const searchController = useRef(null);
    const reverseController = useRef(null);
    const latestLookup = useRef(0);
    const skipNextSearch = useRef(false);

    const marker = pinIcon(accent);

    //  Debounced Photon autocomplete. The public service asks for gentle use,
    //  so we wait for three characters and 500 ms of quiet.
    useEffect(() => {
        const input = query.trim();

        if (skipNextSearch.current) {
            skipNextSearch.current = false;
            return undefined;
        }

        if (input.length < SEARCH_MIN_LENGTH) return undefined;

        const timer = setTimeout(async () => {
            searchController.current?.abort();
            const controller = new AbortController();
            searchController.current = controller;
            setSearching(true);

            try {
                const places = await searchPlaces(input, controller.signal);
                setSuggestions(places);
                setOpen(places.length > 0);
            } catch (requestError) {
                if (requestError.name !== "AbortError") {
                    console.error("Photon search failed", requestError);
                    setSuggestions([]);
                    setLookupError(
                        "Address search is unavailable right now. You can still pick the pin on the map.",
                    );
                }
            } finally {
                if (!controller.signal.aborted) setSearching(false);
            }
        }, SEARCH_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [query]);

    useEffect(
        () => () => {
            searchController.current?.abort();
            reverseController.current?.abort();
        },
        [],
    );

    //  Esc closes only the full-view map first. The capture phase runs
    //  before the parent dialog's Esc handler, so stop it reaching there.
    useEffect(() => {
        if (!expanded) return undefined;

        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            event.preventDefault();
            setExpanded(false);
            setAdjusting(false);
        };

        window.addEventListener("keydown", handleKeyDown, true);
        return () => window.removeEventListener("keydown", handleKeyDown, true);
    }, [expanded]);

    const reverseGeocode = async (lat, lng) => {
        const roundedLat = Number(lat.toFixed(6));
        const roundedLng = Number(lng.toFixed(6));
        const coordsText = `${roundedLat.toFixed(5)}, ${roundedLng.toFixed(5)}`;

        //  Move the pin immediately, then fill in the readable address.
        onChange({
            placeId: null,
            name: "",
            address: coordsText,
            label: "",
            city: "",
            state: "",
            postalCode: "",
            lat: roundedLat,
            lng: roundedLng,
        });
        skipNextSearch.current = true;
        setQuery(coordsText);
        setResolving(true);
        setLookupError("");
        setMapOnly(false);

        reverseController.current?.abort();
        const controller = new AbortController();
        reverseController.current = controller;
        const ticket = latestLookup.current + 1;
        latestLookup.current = ticket;

        try {
            const stop = await reverseGeocodePoint(roundedLat, roundedLng, controller.signal);
            if (latestLookup.current !== ticket) return;

            onChange(
                stop ?? {
                    placeId: null,
                    name: "",
                    address: coordsText,
                    label: "Pinned location",
                    city: "",
                    state: "",
                    postalCode: "",
                    lat: roundedLat,
                    lng: roundedLng,
                },
            );
            skipNextSearch.current = true;
            setQuery(stop?.address ?? coordsText);
        } catch (requestError) {
            if (requestError.name !== "AbortError" && latestLookup.current === ticket) {
                setLookupError("Pin moved, but the address lookup failed.");
            }
        } finally {
            if (latestLookup.current === ticket) setResolving(false);
        }
    };

    const selectSuggestion = (suggestion) => {
        setOpen(false);
        setSuggestions([]);
        setAdjusting(false);
        skipNextSearch.current = true;
        setQuery(suggestion.address || suggestion.name);
        onChange({
            placeId: suggestion.placeId,
            name: suggestion.name,
            address: suggestion.address,
            label: suggestion.label,
            city: suggestion.city ?? "",
            state: suggestion.state ?? "",
            postalCode: suggestion.postalCode ?? "",
            lat: suggestion.lat,
            lng: suggestion.lng,
        });
    };

    const handleInputChange = (event) => {
        const next = event.target.value;
        setQuery(next);
        setLookupError("");

        //  Editing the text invalidates the previously picked coordinates.
        if (value) onChange(null);
        setAdjusting(false);
        if (next.trim().length < SEARCH_MIN_LENGTH) {
            setSuggestions([]);
            setSearching(false);
            setOpen(false);
        }
    };

    const clear = () => {
        setQuery("");
        setSuggestions([]);
        setOpen(false);
        setAdjusting(false);
        setMapOnly(false);
        setLookupError("");
        onChange(null);
    };

    //  The inline map is only a preview — dropping/adjusting a pin happens
    //  in the full-view map (sidebar + large map), not in the small box.
    const openExpandedMap = () => {
        if (value) setAdjusting(true);
        else setMapOnly(true);
        setExpanded(true);
    };

    const closeExpandedMap = () => {
        setExpanded(false);
        setAdjusting(false);
    };

    //  "Use current location": ask the browser for this device's GPS
    //  position, then run it through the same reverse-geocode flow as a
    //  tapped/dragged pin — so pickup and drop behave identically, and
    //  the user can still fine-tune the pin with "Adjust on map".
    //  Geolocation needs a secure context (https, or localhost in dev);
    //  denial/timeout degrade to the existing lookup-error message.
    const handleUseCurrentLocation = () => {
        if (locating) return;

        if (!window.isSecureContext || !("geolocation" in navigator)) {
            setLookupError(
                "Current location isn't available in this browser or connection. Search, or drop the pin on the map instead.",
            );
            return;
        }

        setLocating(true);
        setLookupError("");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocating(false);
                setOpen(false);
                setSuggestions([]);
                reverseGeocode(position.coords.latitude, position.coords.longitude);
            },
            (geoError) => {
                setLocating(false);
                if (geoError.code === geoError.PERMISSION_DENIED) {
                    setLookupError(
                        "Location permission denied. Allow location for this site in your browser settings, or search / drop the pin on the map.",
                    );
                } else if (geoError.code === geoError.TIMEOUT) {
                    setLookupError(
                        "Timed out getting your current location. Try again, or search / drop the pin on the map.",
                    );
                } else {
                    setLookupError(
                        "Couldn't get your current location. Check GPS or network, or search / drop the pin on the map.",
                    );
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
        );
    };

    const interactive = adjusting || (mapOnly && !value);
    const showMap = Boolean(value) || mapOnly;
    const meta = error
        ? error
        : resolving
          ? "Looking up this address…"
          : value
            ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : (hint ?? "Pick a suggestion, drop the pin, or use your current location.");

    //  One search field, rendered inline in the form and again in the
    //  full-view map sidebar (with a different input id). Both instances
    //  share the same query/suggestions state, so searching while the
    //  full map is open moves the pin there too.
    const renderSearchField = (inputId) => (
        <div className="relative">
            <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
            />
            {(searching || resolving || locating) && (
                <Loader2
                    className={cn(
                        "absolute top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-muted",
                        value ? "right-9" : "right-3",
                    )}
                    strokeWidth={2}
                    aria-hidden="true"
                />
            )}
            <input
                id={inputId}
                type="text"
                role="combobox"
                aria-expanded={open && suggestions.length > 0}
                aria-controls={`${inputId}-suggestions`}
                aria-label={label}
                autoComplete="off"
                value={query}
                onChange={handleInputChange}
                onFocus={() => suggestions.length > 0 && setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={(event) => {
                    if (event.key === "Escape") setOpen(false);
                }}
                placeholder={placeholder}
                className={cn(
                    "h-10 w-full rounded-control border border-line bg-surface pr-9 pl-9 text-[14px] leading-5 text-ink placeholder:text-ink-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none",
                    error && "border-danger",
                )}
            />
            {value && (
                <button
                    type="button"
                    onClick={clear}
                    aria-label={`Clear ${label.toLowerCase()}`}
                    className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
            )}

            {open && suggestions.length > 0 && (
                <ul
                    id={`${inputId}-suggestions`}
                    role="listbox"
                    className="absolute top-full right-0 left-0 z-[1000] mt-1 max-h-56 overflow-y-auto rounded-control border border-line-soft bg-surface py-1 shadow-lg"
                >
                    {suggestions.map((suggestion) => (
                        <li key={suggestion.key} role="option" aria-selected="false">
                            <button
                                type="button"
                                //  mousedown fires before the input blur closes the list
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => selectSuggestion(suggestion)}
                                className="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors hover:bg-primary-soft"
                            >
                                <MapPin
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                                    strokeWidth={2}
                                />
                                <span className="min-w-0">
                                    <span className="block truncate text-[13px] font-semibold text-ink">
                                        {suggestion.name || suggestion.label}
                                    </span>
                                    <span className="block truncate text-[11px] text-ink-muted">
                                        {suggestion.address}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                    <li className="px-3 py-1 text-[10px] text-ink-muted">
                        Search by Photon · data © OpenStreetMap contributors
                    </li>
                </ul>
            )}
        </div>
    );

    const renderCurrentLocationButton = (className) => (
        <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            aria-label="Use my current location"
            className={className}
        >
            {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} aria-hidden="true" />
            ) : (
                <LocateFixed className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            )}
            {locating ? "Finding you…" : "Use current location"}
        </button>
    );

    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={`${id}-search`}
                className="text-[13px] leading-[18px] font-semibold text-ink-soft"
            >
                {label}
            </label>

            {renderSearchField(`${id}-search`)}

            {showMap && (
                <div className="overflow-hidden rounded-control border border-line bg-surface">
                    <div
                        className={cn("relative isolate", !interactive && "cursor-pointer")}
                        title={interactive ? undefined : "Open full map"}
                        onClick={() => {
                            if (!interactive) openExpandedMap();
                        }}
                    >
                        <MapContainer
                            key={interactive ? "picking" : "preview"}
                            center={value ? [value.lat, value.lng] : [MAPS_DEFAULT_CENTER.lat, MAPS_DEFAULT_CENTER.lng]}
                            zoom={value ? PIN_ZOOM : MAPS_DEFAULT_ZOOM}
                            className={interactive ? "h-64 w-full" : "h-44 w-full"}
                            dragging={interactive}
                            scrollWheelZoom={interactive}
                            doubleClickZoom={interactive}
                            boxZoom={interactive}
                            keyboard={interactive}
                            touchZoom={interactive}
                            zoomControl={interactive}
                        >
                            <TileLayer url={MAP_TILES_URL} attribution={MAP_ATTRIBUTION} />
                            <MapClickHandler enabled={interactive} onPick={reverseGeocode} />
                            {value && <MapFollower lat={value.lat} lng={value.lng} />}
                            {value && (
                                <Marker
                                    position={[value.lat, value.lng]}
                                    icon={marker}
                                    draggable={adjusting}
                                    eventHandlers={{
                                        dragend: (event) => {
                                            const { lat, lng } = event.target.getLatLng();
                                            reverseGeocode(lat, lng);
                                        },
                                    }}
                                />
                            )}
                        </MapContainer>
                        {interactive && (
                            <span className="pointer-events-none absolute top-2 left-2 z-[500] rounded-full bg-ink/75 px-2 py-1 text-[10px] font-semibold text-white">
                                Tap the map or drag the pin
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={openExpandedMap}
                            aria-label={`Open ${label.toLowerCase()} map in full view`}
                            title="Open full map"
                            className="absolute top-2 right-2 z-[500] inline-flex h-7 items-center gap-1 rounded-[5px] border border-line bg-surface/95 px-2 text-[11px] font-semibold text-primary shadow-sm transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        >
                            <Maximize2 className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                            Expand
                        </button>
                        <button
                            type="button"
                            onClick={(event) => {
                                //  Don't bubble into the preview wrapper,
                                //  which would also open the full map.
                                event.stopPropagation();
                                handleUseCurrentLocation();
                            }}
                            disabled={locating}
                            aria-label="Use my current location"
                            title="Use my current location"
                            className="absolute top-11 right-2 z-[500] inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-line bg-surface/95 text-primary shadow-sm transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:opacity-60"
                        >
                            {locating ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} aria-hidden="true" />
                            ) : (
                                <LocateFixed className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                            )}
                        </button>
                    </div>

                    {value ? (
                        <div className="flex items-start gap-2 px-3 py-2">
                            <MapPin
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                                strokeWidth={2}
                                aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                                {value.name ? (
                                    <p className="m-0 truncate text-[12.5px] leading-4 font-semibold text-ink">
                                        {value.name}
                                    </p>
                                ) : null}
                                <p className="m-0 line-clamp-2 text-[11.5px] leading-4 text-ink-soft">
                                    {value.address}
                                </p>
                                <p
                                    className={cn(
                                        "m-0 mt-0.5 text-[10.5px] leading-4 tabular-nums",
                                        error ? "text-danger" : "text-ink-muted",
                                    )}
                                >
                                    {meta}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={openExpandedMap}
                                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[5px] border border-primary-border bg-surface px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                            >
                                {adjusting ? (
                                    <>
                                        <Check className="h-3 w-3" strokeWidth={2.5} />
                                        Done
                                    </>
                                ) : (
                                    "Adjust on map"
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
                            <p className="m-0 text-[11px] text-ink-muted">
                                Tap the map to drop the pin, or search above.
                            </p>
                            <button
                                type="button"
                                onClick={() => setMapOnly(false)}
                                className="text-[11px] font-semibold text-primary hover:underline"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!value && !mapOnly && (
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <p
                        className={cn(
                            "m-0 text-[11.5px] leading-4",
                            error ? "text-danger" : "text-ink-muted",
                        )}
                    >
                        {meta}
                    </p>
                    <span className="flex shrink-0 items-center gap-3">
                        {renderCurrentLocationButton(
                            "inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-primary hover:underline disabled:opacity-60",
                        )}
                        <button
                            type="button"
                            onClick={openExpandedMap}
                            className="shrink-0 text-[11px] font-semibold text-primary hover:underline"
                        >
                            Set pin on map
                        </button>
                    </span>
                </div>
            )}

            {value && error && (
                <p className="m-0 text-[11.5px] leading-4 text-danger">{error}</p>
            )}

            {lookupError && !error && (
                <p className="m-0 text-[11px] leading-4 text-warning">{lookupError}</p>
            )}

            {expanded && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${label} map`}
                    className="fixed inset-0 z-[80] flex flex-col bg-surface"
                >
                    <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4">
                        <div className="min-w-0">
                            <h2 className="m-0 text-[16px] font-bold text-ink">
                                {label} — full map
                            </h2>
                            <p className="m-0 mt-0.5 truncate text-[12px] leading-4 text-ink-muted">
                                {value
                                    ? value.address
                                    : "Tap the map to drop the pin, or search on the left."}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeExpandedMap}
                            aria-label="Close full map"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        >
                            <X className="h-4 w-4" strokeWidth={2} />
                        </button>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                        <aside className="relative z-[600] flex max-h-[45vh] shrink-0 flex-col gap-3 overflow-y-auto border-b border-line-soft p-4 md:max-h-none md:w-[340px] md:border-r md:border-b-0">
                            {renderSearchField(`${id}-expanded-search`)}

                            {renderCurrentLocationButton(
                                "inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-control border border-primary-border bg-surface px-3 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:opacity-60",
                            )}

                            {value ? (
                                <div className="flex items-start gap-2">
                                    <MapPin
                                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0">
                                        {value.name ? (
                                            <p className="m-0 text-[13px] leading-4 font-semibold text-ink">
                                                {value.name}
                                            </p>
                                        ) : null}
                                        <p className="m-0 text-[12.5px] leading-4 text-ink-soft">
                                            {value.address}
                                        </p>
                                        <p
                                            className={cn(
                                                "m-0 mt-0.5 text-[11.5px] leading-4 tabular-nums",
                                                error ? "text-danger" : "text-ink-muted",
                                            )}
                                        >
                                            {meta}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <p className="m-0 text-[12.5px] leading-4 text-ink-soft">
                                    No pin yet. Search above, use your current
                                    location, or tap anywhere on the map to drop
                                    the pin.
                                </p>
                            )}

                            <p className="m-0 rounded-control bg-primary-soft/60 px-3 py-2 text-[12px] leading-4 text-ink-soft">
                                Tap the map or drag the pin to adjust. Scroll or
                                pinch to zoom.
                            </p>

                            {lookupError && !error && (
                                <p className="m-0 text-[11px] leading-4 text-warning">
                                    {lookupError}
                                </p>
                            )}

                            <div className="mt-auto flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeExpandedMap}
                                    className="inline-flex h-9 items-center justify-center rounded-control border border-primary-border bg-surface px-3 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                                >
                                    Close
                                </button>
                                <button
                                    type="button"
                                    onClick={closeExpandedMap}
                                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-control bg-primary px-3 text-[13px] font-semibold text-white transition-colors hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                                >
                                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                                    Done
                                </button>
                            </div>
                        </aside>

                        <div className="relative isolate min-h-[280px] flex-1 md:min-h-0">
                            <MapContainer
                                key="expanded"
                                center={
                                    value
                                        ? [value.lat, value.lng]
                                        : [
                                              MAPS_DEFAULT_CENTER.lat,
                                              MAPS_DEFAULT_CENTER.lng,
                                          ]
                                }
                                zoom={value ? PIN_ZOOM : MAPS_DEFAULT_ZOOM}
                                className="h-full w-full"
                                dragging
                                scrollWheelZoom
                                doubleClickZoom
                                boxZoom
                                keyboard
                                touchZoom
                                zoomControl
                            >
                                <TileLayer url={MAP_TILES_URL} attribution={MAP_ATTRIBUTION} />
                                <MapSizeFixer />
                                <MapClickHandler enabled onPick={reverseGeocode} />
                                {value && <MapFollower lat={value.lat} lng={value.lng} />}
                                {value && (
                                    <Marker
                                        position={[value.lat, value.lng]}
                                        icon={marker}
                                        draggable
                                        eventHandlers={{
                                            dragend: (event) => {
                                                const { lat, lng } =
                                                    event.target.getLatLng();
                                                reverseGeocode(lat, lng);
                                            },
                                        }}
                                    />
                                )}
                            </MapContainer>
                            <span className="pointer-events-none absolute top-2 left-2 z-[500] rounded-full bg-ink/75 px-2 py-1 text-[10px] font-semibold text-white">
                                Tap the map or drag the pin
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
