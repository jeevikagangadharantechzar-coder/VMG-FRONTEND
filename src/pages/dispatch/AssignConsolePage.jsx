import { Plus, Route as RouteIcon, Send } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { TripTypeSelector } from "../../components/dispatch/TripTypeSelector";
import {
    CONSOLE_ASSIGNMENT,
    CONSOLE_EXTRA_PAIRS,
    DISPATCH_TRUCKS,
} from "../../data/dispatchData";

function buildPairs(trip) {
    const base = CONSOLE_ASSIGNMENT.pairs.map((pair) => ({ ...pair }));

    if (!trip) return base;

    return [
        {
            ...base[0],
            orderId: trip.orderId,
            customer: trip.customer.replace(" Sdn Bhd", ""),
            from: trip.from,
            to: trip.to,
        },
        ...base.slice(1),
    ];
}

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
    const trip = state?.trip ?? null;

    const [tripType, setTripType] = useState("console");
    const [pairs, setPairs] = useState(() => buildPairs(trip));

    const orderId = trip?.orderId ?? CONSOLE_ASSIGNMENT.orderId;
    const driverName =
        state?.driver ??
        CONSOLE_ASSIGNMENT.driver.split(" - ")[0];

    const truckLabel = state?.truck
        ? [
            state.truck,
            state.truckSize ??
            DISPATCH_TRUCKS.find((truck) => truck.value === state.truck)?.size,
            "lorry",
        ]
            .filter(Boolean)
            .join(" · ")
        : CONSOLE_ASSIGNMENT.truck;

    const addPair = () => {
        const next = CONSOLE_EXTRA_PAIRS.find(
            (pair) => !pairs.some((item) => item.orderId === pair.orderId),
        );
        if (next) setPairs((current) => [...current, next]);
    };

    const removePair = (orderIdToRemove) => {
        setPairs((current) =>
            current.filter((pair) => pair.orderId !== orderIdToRemove),
        );
    };

    const handleSend = () => {
        if (pairs.length === 0) return;

        navigate("/dispatch", {
            state: {
                notice: `${orderId} console sent to ${driverName} for confirmation.`,
            },
        });
    };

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
                    Orders
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                    to={`/orders/${orderId}`}
                    className="font-medium text-ink-muted no-underline transition-colors hover:text-primary"
                >
                    {orderId}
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
                    >
                        Cancel
                    </Button>
                    <Button size="sm" onClick={handleSend} disabled={pairs.length === 0}>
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
                            value={tripType}
                            onChange={setTripType}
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
                                {pairs.length} pairs · {pairs.length * 2} stops
                            </p>
                        </div>

                        {pairs.length === 0 ? (
                            <p className="m-0 px-4 py-8 text-center text-[12px] text-ink-muted">
                                Add a priced order to start this console.
                            </p>
                        ) : (
                            <ul className="m-0 list-none p-0">
                                {pairs.map((pair, index) => (
                                    <li
                                        key={pair.orderId}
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
                                                {pair.orderId} · {pair.customer}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => removePair(pair.orderId)}
                                            className="shrink-0 rounded-md bg-danger-soft px-3 py-1.5 text-[15px] leading-4 font-bold text-danger transition-colors hover:bg-danger/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/25"
                                            aria-label={`Remove pair ${index + 1}`}
                                        >
                                            Remove
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <button
                            type="button"
                            onClick={addPair}
                            className="flex w-full items-center justify-center gap-1.5 border-t border-line-soft py-3 text-[11.5px] font-semibold text-primary transition-colors hover:bg-primary-soft/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                            Add pickup &amp; drop-off pair from priced orders
                        </button>
                    </Card>
                </div>

                <Card className="p-4">
                    <h2 className="m-0 font-bold text-ink">
                        Driver &amp; truck
                    </h2>
                    <dl className="m-0 mt-3 flex flex-col gap-2.5">
                        <SummaryRow label="Driver" value={`${driverName} - available`} />
                        <SummaryRow label="Truck" value={truckLabel} />
                        <SummaryRow
                            label="Total load"
                            value={`${CONSOLE_ASSIGNMENT.totalLoad.split(" across ")[0]} across ${pairs.length} pairs`}
                        />
                        <SummaryRow
                            label="Reject window"
                            value={CONSOLE_ASSIGNMENT.rejectWindow}
                        />
                    </dl>
                </Card>
            </div>
        </div>
    );
}

export default AssignConsolePage;
