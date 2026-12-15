import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Check, Loader2, MapPin, Search, X } from "lucide-react";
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

    return {
        placeId:
            properties.osm_type && properties.osm_id
                ? `${String(properties.osm_type)[0].toUpperCase()}${properties.osm_id}`
                : null,
        name,
        address: address || name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        label:
            properties.city ||
            properties.district ||
            properties.county ||
            properties.state ||
            name ||
            "Pinned location",
        // Structured fields the bookings API requires (address + city +
        // state per stop). Photon returns them separately from the
        // formatted address, so keep them on the stop value.
        city: properties.city || properties.district || properties.county || "",
        state: properties.state || "",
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

    const interactive = adjusting || (mapOnly && !value);
    const showMap = Boolean(value) || mapOnly;
    const meta = error
        ? error
        : resolving
          ? "Looking up this address…"
          : value
            ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : (hint ?? "Pick a suggestion, or drop the pin on the map.");

    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={`${id}-search`}
                className="text-[13px] leading-[18px] font-semibold text-ink-soft"
            >
                {label}
            </label>

            <div className="relative">
                <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    strokeWidth={2}
                    aria-hidden="true"
                />
                {(searching || resolving) && (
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
                    id={`${id}-search`}
                    type="text"
                    role="combobox"
                    aria-expanded={open && suggestions.length > 0}
                    aria-controls={`${id}-suggestions`}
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
                        id={`${id}-suggestions`}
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

            {showMap && (
                <div className="overflow-hidden rounded-control border border-line bg-surface">
                    <div className="relative">
                        <MapContainer
                            key={interactive ? "picking" : "preview"}
                            center={value ? [value.lat, value.lng] : [MAPS_DEFAULT_CENTER.lat, MAPS_DEFAULT_CENTER.lng]}
                            zoom={value ? PIN_ZOOM : MAPS_DEFAULT_ZOOM}
                            className={interactive ? "h-56 w-full" : "h-32 w-full"}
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
                                onClick={() => setAdjusting((current) => !current)}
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
                <div className="flex items-center justify-between gap-2">
                    <p
                        className={cn(
                            "m-0 text-[11.5px] leading-4",
                            error ? "text-danger" : "text-ink-muted",
                        )}
                    >
                        {meta}
                    </p>
                    <button
                        type="button"
                        onClick={() => setMapOnly(true)}
                        className="shrink-0 text-[11px] font-semibold text-primary hover:underline"
                    >
                        Set pin on map
                    </button>
                </div>
            )}

            {value && error && (
                <p className="m-0 text-[11.5px] leading-4 text-danger">{error}</p>
            )}

            {lookupError && !error && (
                <p className="m-0 text-[11px] leading-4 text-warning">{lookupError}</p>
            )}
        </div>
    );
}
