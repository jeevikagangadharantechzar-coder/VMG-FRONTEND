import { Check, Sparkles } from "lucide-react";
import { Card } from "../../ui/Card";
import { StatusBadge } from "../../ui/StatusBadge";
import { cn } from "../../../utils/cn";

function MatchRow({ trip, selected, onSelect }) {
    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={cn(
                "w-full rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                selected
                    ? "border-primary bg-primary-soft/50"
                    : "border-line-soft bg-surface hover:bg-surface-subtle",
            )}
        >
            <div className="flex items-start gap-2.5">
                <span
                    className={cn(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2",
                        selected ? "border-primary" : "border-line",
                    )}
                    aria-hidden="true"
                >
                    {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="m-0 text-[15px] font-semibold text-ink">
                            {trip.id} · {trip.from} → {trip.to}
                        </p>
                        {trip.tone === "best" ? (
                            <StatusBadge tone="success">Best match</StatusBadge>
                        ) : (
                            <StatusBadge tone="warning">Timing risk</StatusBadge>
                        )}
                    </div>
                    <p className="m-0 mt-1 text-[13px] leading-4 text-ink-muted">
                        {trip.customer} · One way · Drop ETA {trip.eta} · {trip.plate} ·{" "}
                        {trip.capacityLabel}, {trip.note} · {trip.driver}
                    </p>
                </div>
            </div>
        </button>
    );
}

/** Candidate one-way trips that can be joined to the booking under review. */
export function MatchingTripsCard({ order, matches, selectedId, onSelect }) {
    const chips = [
        `Drop city = ${order.from}`,
        "Not completed",
        "Timing fits",
        `Capacity ≥ ${order.weight}`,
        "Goods type fits",
    ];

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="m-0 text-[15px] leading-5 font-semibold text-ink">Matching one-way trips</h2>
                        <p className="m-0 mt-0.5 text-[13px] leading-5 text-ink-muted">
                            Found by the system: drop city matches the new pickup, trip not
                            completed, timing, truck capacity and goods type fit.
                        </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[10.5px] font-semibold text-ink-muted">
                        <Sparkles className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        {matches.length} matches
                    </span>
                </div>

                <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-1.5 p-0">
                    {chips.map((chip) => (
                        <li
                            key={chip}
                            className="inline-flex items-center gap-1 rounded-full border border-success-border bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success"
                        >
                            <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                            {chip}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="flex flex-col gap-2 p-3">
                {matches.length === 0 ? (
                    <p className="m-0 rounded-lg bg-surface-subtle px-3 py-6 text-center text-[12.5px] text-ink-muted">
                        {order.tripType === "1 way"
                            ? `No one-way trips end at ${order.from}. Assign this booking as a new trip instead.`
                            : "This order is already a two-way trip."}
                    </p>
                ) : (
                    matches.map((trip) => (
                        <MatchRow
                            key={trip.id}
                            trip={trip}
                            selected={trip.id === selectedId}
                            onSelect={() => onSelect(trip.id)}
                        />
                    ))
                )}
            </div>
        </Card>
    );
}
