import { useCallback, useEffect, useMemo, useState } from "react";
import { trackingApi } from "../../api/trackingApi";
import { TrackingMap } from "../../components/tracking/TrackingMap";
import { TrackingTripList } from "../../components/tracking/TrackingTripList";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchInput } from "../../components/ui/SearchInput";
import { liveEvents } from "../../utils/liveEvents";
import { withPosition } from "../../utils/tracking";

// Positions arrive live. The list is also reloaded now and then to pick up
// trips that started or were delivered, and trucks that lost signal.
const RELOAD_MS = 30_000;

export function TrackingPage() {
    const [trips, setTrips] = useState(null); // null = first load
    const [total, setTotal] = useState(0);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [detailError, setDetailError] = useState("");
    const [now, setNow] = useState(() => Date.now());

    const load = useCallback(async () => {
        try {
            const result = await trackingApi.listRunning();
            // A live position may be newer than the list that was on its way.
            setTrips((current) => {
                const known = new Map((current ?? []).map((trip) => [trip.id, trip.position]));
                return result.trips.map((trip) => withPosition(trip, known.get(trip.id)));
            });
            setTotal(result.total);
            // The opened trip was delivered: back to the full map.
            setSelectedId((id) => (result.trips.some((trip) => trip.id === id) ? id : null));
            setError("");
        } catch (loadError) {
            setError(loadError?.message || "Could not load the running trips.");
        } finally {
            setNow(Date.now());
        }
    }, []);

    useEffect(() => {
        const first = setTimeout(load, 0);
        const timer = setInterval(load, RELOAD_MS);
        return () => {
            clearTimeout(first);
            clearInterval(timer);
        };
    }, [load]);

    useEffect(() => {
        const onLocation = ({ detail: { bookingId, position } }) => {
            setNow(Date.now());
            setTrips((current) =>
                current?.map((trip) => (trip.id === bookingId ? withPosition(trip, position) : trip)) ?? current,
            );
            setDetail((current) => {
                if (current?.id !== bookingId || !position) return current;
                const last = current.path[current.path.length - 1];
                if (last && new Date(position.recordedAt) <= new Date(last.recordedAt)) return current;
                return { ...current, path: [...current.path, position] };
            });
        };
        liveEvents.addEventListener("location", onLocation);
        return () => liveEvents.removeEventListener("location", onLocation);
    }, []);

    // Stops and travelled path of the opened trip.
    useEffect(() => {
        if (selectedId == null) return undefined;
        let cancelled = false;
        trackingApi.getTrip(selectedId)
            .then((trip) => !cancelled && setDetail(trip))
            .catch((loadError) => !cancelled &&
                setDetailError(loadError?.message || "Could not load the travelled path."));
        return () => {
            cancelled = true;
        };
    }, [selectedId]);

    const select = (id) => {
        setDetailError("");
        setDetail(null);
        setSelectedId(id);
    };

    const visibleTrips = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return trips ?? [];
        return (trips ?? []).filter((trip) =>
            [trip.truckNo, trip.driver?.name, trip.bookingCode, trip.customer?.displayName]
                .some((value) => value?.toLowerCase().includes(term)),
        );
    }, [trips, search]);

    return (
        <div>
            <PageHeader
                eyebrow="Operations"
                title="Live tracking"
                description="Trucks on a running trip, from Start trip until delivery. Select a truck to see its stops and the way it has travelled."
                actions={selectedId != null && (
                    <Button variant="secondary" size="md" onClick={() => select(null)}>
                        Show all trucks
                    </Button>
                )}
            />

            {(error || detailError) && (
                <div className="mb-3 flex flex-wrap items-center gap-3">
                    <Alert type="error" className="min-w-0 flex-1">{error || detailError}</Alert>
                    {error && <Button variant="secondary" size="sm" onClick={load}>Retry</Button>}
                </div>
            )}

            <div className="grid gap-4 lg:h-[calc(100vh-240px)] lg:min-h-[460px] lg:grid-cols-[320px_minmax(0,1fr)]">
                <Card className="order-2 flex min-h-0 flex-col overflow-hidden lg:order-1">
                    <div className="border-b border-line-soft p-3">
                        <SearchInput
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Truck, driver, trip or customer"
                            label="Search running trips"
                        />
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        {visibleTrips.length > 0 ? (
                            <TrackingTripList
                                trips={visibleTrips}
                                selectedId={selectedId}
                                now={now}
                                onSelect={select}
                            />
                        ) : (
                            <p className="m-0 px-4 py-10 text-center text-[13px] text-ink-muted" aria-live="polite">
                                {trips === null
                                    ? error ? "No trips loaded." : "Loading running trips…"
                                    : search.trim()
                                        ? "No running trip matches your search."
                                        : "No trips are running. A truck appears here when its driver taps Start trip."}
                            </p>
                        )}
                    </div>
                    {trips !== null && total > trips.length && (
                        <p className="m-0 border-t border-line-soft px-4 py-2 text-[12px] text-ink-muted">
                            Showing the first {trips.length} of {total} running trips.
                        </p>
                    )}
                </Card>

                <Card className="order-1 h-[380px] overflow-hidden lg:order-2 lg:h-auto">
                    <TrackingMap
                        trips={visibleTrips}
                        detail={detail?.id === selectedId ? detail : null}
                        selectedId={selectedId}
                        now={now}
                        onSelect={select}
                    />
                </Card>
            </div>
        </div>
    );
}

export default TrackingPage;
