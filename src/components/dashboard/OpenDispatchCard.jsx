import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../ui/Card";

// Trips that still need a driver/truck assignment

export function OpenDispatchCard({ trips }) {
    return (
        <Card className="flex flex-col">
            <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-5">
                <div>
                    <h2 className="m-0 font-semibold text-ink">Open dispatch</h2>
                    <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                        {trips.length} trips waiting for driver
                    </p>
                </div>
                <Link
                    to="/dispatch"
                    className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-muted no-underline transition-colors hover:bg-surface-muted hover:text-primary"
                    aria-label="Open dispatch"
                >
                    <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </Link>
            </div>

            <ul className="m-0 flex list-none flex-col p-0">
                {trips.map((trip) => (
                    <li
                        key={trip.id}
                        className="flex items-center gap-3 border-t border-line-soft px-4 py-3 sm:px-5"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-[12px] font-semibold text-ink">
                                {trip.route}
                            </p>
                            <p className="m-0 mt-0.5 truncate text-[11px] text-ink-muted">
                                {trip.id} · {trip.load} · {trip.pickup}
                            </p>
                        </div>
                        <Link
                            to="/dispatch"
                            className="inline-flex h-7 shrink-0 items-center rounded-control border border-line px-2.5 text-[11px] font-semibold text-primary no-underline transition-colors hover:border-primary-border hover:bg-primary-soft"
                        >
                            Assign
                        </Link>
                    </li>
                ))}
            </ul>
        </Card>
    );
}