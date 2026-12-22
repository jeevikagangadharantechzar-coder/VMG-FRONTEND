import { ArrowRight } from "lucide-react";
import { cn } from "../../utils/cn";
import { lastSeen } from "../../utils/tracking";

function signal(position) {
    if (!position) return { label: "No location", className: "bg-surface-muted text-ink-muted" };
    if (!position.isLive) return { label: "No signal", className: "bg-warning-soft text-warning" };
    return { label: "Live", className: "bg-success-soft text-success" };
}

export function TrackingTripList({ trips, selectedId, now, onSelect }) {
    return (
        <ul className="m-0 list-none divide-y divide-line-soft p-0" aria-label="Running trips">
            {trips.map((trip) => {
                const { label, className } = signal(trip.position);
                const isSelected = trip.id === selectedId;
                return (
                    <li key={trip.id}>
                        <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelect(isSelected ? null : trip.id)}
                            className={cn(
                                "block w-full cursor-pointer border-0 px-4 py-3 text-left transition-colors",
                                isSelected ? "bg-primary-soft" : "bg-surface hover:bg-surface-subtle",
                            )}
                        >
                            <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-[13px] font-bold text-ink">
                                    {trip.truckNo ?? "No truck"}
                                </span>
                                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", className)}>
                                    {label}
                                </span>
                            </span>
                            <span className="mt-0.5 block truncate text-[12px] text-ink-soft">
                                {trip.driver?.name ?? "No driver"} · {trip.bookingCode}
                            </span>
                            <span className="mt-1 flex min-w-0 items-center gap-1 text-[12px] text-ink-muted">
                                <span className="truncate">{trip.from?.title ?? "-"}</span>
                                <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{trip.to?.title ?? "-"}</span>
                            </span>
                            <span className="mt-1 block text-[11.5px] text-ink-muted">
                                {lastSeen(trip.position, now)}
                                {trip.position?.isLive && trip.position.speedKmh != null &&
                                    ` · ${trip.position.speedKmh} km/h`}
                            </span>
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}
