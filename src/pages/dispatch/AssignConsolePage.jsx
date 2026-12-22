import { Plus, Route as RouteIcon, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { dispatchApi } from "../../api/dispatchApi";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { TripTypeSelector } from "../../components/dispatch/TripTypeSelector";
import { toDispatchTrip } from "../../utils/dispatch";

const formatTonnes = (value) => `${Math.round(value * 100) / 100} t`;

function SummaryRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <dt className="m-0 text-[11.5px] leading-5 text-ink-muted">{label}</dt>
            <dd className="m-0 text-right text-[11.5px] leading-5 font-semibold text-ink">
                {value}
            </dd>
        </div>
    );
}

/** Full-page console assignment — several pickup/drop-off pairs on one truck. */
export function AssignConsolePage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    // Trip, driver and truck picked in the Dispatch drawer.
    const trip = state?.trip ?? null;
    const { driver: driverName, driverId, truckId, truckCapacity } = state ?? {};

    const [pairs, setPairs] = useState(() => (trip ? [trip] : []));
    // Priced trips without a driver; null until the list is opened.
    const [candidates, setCandidates] = useState(null);
    const [loadingTrips, setLoadingTrips] = useState(false);
    const [sending, setSending] = useState(false);

    const addable = useMemo(
        () =>
            (candidates ?? []).filter(
                (item) => !pairs.some((pair) => pair.bookingId === item.bookingId),
            ),
        [candidates, pairs],
    );
    const totalLoad = pairs.reduce((sum, pair) => sum + Number(pair.tonnage ?? 0), 0);
    const totalStops = pairs.reduce((sum, pair) => sum + pair.stops, 0);
    // Rounded: 0.1 + 0.2 is not 0.3 in JS.
    const overloaded =
        truckCapacity != null && Math.round(totalLoad * 100) > Math.round(truckCapacity * 100);

    const openTrips = async () => {
        setLoadingTrips(true);
        try {
            const { items } = await dispatchApi.listAll({ tab: "awaiting" });
            setCandidates(
                items
                    .map(toDispatchTrip)
                    .filter((item) => item.status === "unassigned" || item.status === "rejected"),
            );
        } catch (error) {
            toast.error(error?.message || "Could not load the priced trips.");
        } finally {
            setLoadingTrips(false);
        }
    };

    const removePair = (bookingId) => {
        setPairs((current) => current.filter((pair) => pair.bookingId !== bookingId));
    };

    const handleSend = async () => {
        setSending(true);
        try {
            await dispatchApi.assignConsole({
                bookingIds: pairs.map((pair) => pair.bookingId),
                driverId,
                truckId,
            });
            navigate("/dispatch", {
                state: {
                    notice: `${pairs.length} console ${pairs.length === 1 ? "trip" : "trips"} sent to ${driverName} for confirmation.`,
                },
            });
        } catch (error) {
            toast.error(error?.message || "Could not send the console to the driver.");
            setSending(false);
        }
    };

    // Opened by URL, without picking a trip first.
    if (!trip || !driverId || !truckId) {
        return (
            <Card className="p-8 text-center">
                <h1 className="m-0 text-[20px] font-bold text-ink">No trip selected</h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    Open a trip on the Dispatch page, pick the driver and truck, then choose
                    Console.
                </p>
                <Button size="sm" className="mt-4" onClick={() => navigate("/dispatch")}>
                    Go to Dispatch
                </Button>
            </Card>
        );
    }

    return (
        <div>
            <nav
                className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted"
                aria-label="Breadcrumb"
            >
                <Link
                    to="/orders"
                    className="font-medium text-ink-muted no-underline transition-colors hover:text-primary"
                >
                    Trips
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                    to={`/orders/${trip.bookingId}`}
                    className="font-medium text-ink-muted no-underline transition-colors hover:text-primary"
                >
                    {trip.id}
                </Link>
                <span aria-hidden="true">/</span>
                <span className="font-medium text-ink-soft">Assignment</span>
            </nav>

            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="m-0 text-[22px] leading-7 font-bold tracking-[-0.02em] text-ink sm:text-[26px] sm:leading-8">
                            Assign trip · Console
                        </h1>
                        <StatusBadge tone="primary">Priced</StatusBadge>
                    </div>
                    <p className="m-0 mt-1.5 max-w-2xl text-[13px] leading-5 text-ink-muted">
                        Planner set the trip type to Console: several pickup → drop-off
                        pairs on one truck
                    </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate("/dispatch")}
                        disabled={sending}
                    >
                        Cancel
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleSend}
                        loading={sending}
                        disabled={pairs.length === 0 || overloaded || sending}
                    >
                        <Send className="h-3.5 w-3.5" strokeWidth={2.2} />
                        Send to driver
                    </Button>
                </div>
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <Card className="p-4">
                        <h2 className="m-0 font-bold text-ink">Trip type</h2>
                        <TripTypeSelector
                            value="console"
                            onChange={(type) => {
                                // Another type means one trip: back to its drawer.
                                if (type !== "console") navigate(`/dispatch?bookingId=${trip.bookingId}`);
                            }}
                            className="mt-3"
                        />
                        <p className="m-0 mt-2 text-[11px] leading-4 text-ink-muted">
                            Set by the planner from booking needs, route and vehicle
                            availability.
                        </p>
                    </Card>

                    <Card className="overflow-hidden">
                        <div className="flex items-start justify-between gap-3 border-b border-line-soft px-4 py-3.5">
                            <div className="min-w-0">
                                <h2 className="m-0 font-bold text-ink">
                                    Pickup → drop-off pairs
                                </h2>
                                <p className="m-0 mt-0.5 text-[10.5px] leading-4 text-ink-muted">
                                    Each pickup is delivered to its own drop-off
                                </p>
                            </div>
                            <p className="m-0 shrink-0 text-[10.5px] leading-5 font-medium text-ink-muted">
                                {pairs.length} {pairs.length === 1 ? "pair" : "pairs"} · {totalStops} stops
                            </p>
                        </div>

                        {pairs.length === 0 ? (
                            <p className="m-0 px-4 py-8 text-center text-[12px] text-ink-muted">
                                Add a priced trip to start this console.
                            </p>
                        ) : (
                            <ul className="m-0 list-none p-0">
                                {pairs.map((pair, index) => (
                                    <li
                                        key={pair.bookingId}
                                        className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-0"
                                    >
                                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-ink-muted">
                                            <RouteIcon
                                                className="h-4 w-4"
                                                strokeWidth={1.9}
                                                aria-hidden="true"
                                            />
                                        </span>

                                        <span className="inline-flex shrink-0 items-center rounded-full bg-primary-soft px-2 py-0.5 text-[11px] leading-4 font-bold text-primary">
                                            Pair {index + 1}
                                        </span>

                                        <div className="min-w-0 flex-1">
                                            <p className="m-0 truncate text-[15px] leading-4 font-semibold text-ink">
                                                {pair.from}{" "}
                                                <span className="text-ink-muted">→</span>{" "}
                                                {pair.to}
                                            </p>
                                            <p className="m-0 mt-0.5 text-[13px] leading-4 text-ink-muted">
                                                {pair.id} · {pair.customer} · {pair.cargo}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => removePair(pair.bookingId)}
                                            className="shrink-0 rounded-md bg-danger-soft px-3 py-1.5 text-[15px] leading-4 font-bold text-danger transition-colors hover:bg-danger/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/25"
                                            aria-label={`Remove pair ${index + 1}`}
                                        >
                                            Remove
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {candidates && (
                            <div className="border-t border-line-soft bg-surface-subtle px-4 py-3">
                                <p className="m-0 text-[12px] font-bold text-ink">Priced trips</p>
                                {addable.length === 0 ? (
                                    <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                        No other priced trips are waiting for a driver.
                                    </p>
                                ) : (
                                    <ul className="m-0 mt-1 max-h-72 list-none overflow-y-auto p-0">
                                        {addable.map((item) => (
                                            <li
                                                key={item.bookingId}
                                                className="flex items-center gap-3 border-b border-line-soft py-2 last:border-0"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="m-0 truncate text-[13px] font-semibold text-ink">
                                                        {item.from} → {item.to}
                                                    </p>
                                                    <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                                                        {item.id} · {item.customer} · {item.cargo} · {item.pickup}
                                                    </p>
                                                </div>
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    aria-label={`Add ${item.id}`}
                                                    onClick={() => setPairs((current) => [...current, item])}
                                                >
                                                    Add
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={openTrips}
                            disabled={loadingTrips}
                            className="flex w-full items-center justify-center gap-1.5 border-t border-line-soft py-3 text-[11.5px] font-semibold text-primary transition-colors hover:bg-primary-soft/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                            {loadingTrips
                                ? "Loading priced trips…"
                                : candidates
                                  ? "Refresh priced trips"
                                  : "Add pickup & drop-off pair from priced trips"}
                        </button>
                    </Card>
                </div>

                <Card className="p-4">
                    <h2 className="m-0 font-bold text-ink">
                        Driver &amp; truck
                    </h2>
                    <dl className="m-0 mt-3 flex flex-col gap-2.5">
                        <SummaryRow label="Driver" value={driverName} />
                        <SummaryRow label="Truck" value={state.truckTitle ?? state.truck} />
                        <SummaryRow
                            label="Total load"
                            value={`${formatTonnes(totalLoad)} across ${pairs.length} ${pairs.length === 1 ? "pair" : "pairs"}`}
                        />
                        <SummaryRow
                            label="Reject window"
                            value="3 hours, reason required"
                        />
                    </dl>
                    {overloaded && (
                        <p role="alert" className="m-0 mt-3 text-[12px] leading-5 font-semibold text-danger">
                            Too heavy: this truck carries up to {formatTonnes(truckCapacity)}. Remove a
                            pair or pick a bigger truck.
                        </p>
                    )}
                </Card>
            </div>
        </div>
    );
}

export default AssignConsolePage;
