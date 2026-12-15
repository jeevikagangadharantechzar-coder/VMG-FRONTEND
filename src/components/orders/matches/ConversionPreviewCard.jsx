import { ChevronRight } from "lucide-react";
import { Card } from "../../ui/Card";
import { cn } from "../../../utils/cn";
import { getConversionLegs, getConversionNotes } from "../../../utils/tripMatches";

const LEG_STATUS_TONES = {
    info: "bg-primary-soft text-primary",
    warning: "bg-warning-soft text-warning",
};

// What the trip looks like once the booking is joined to it
export function ConversionPreviewCard({ order, trip }) {
    const legs = getConversionLegs(order, trip);
    const notes = getConversionNotes(order, trip);

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-3">
                <h3 className="m-0 text-[15px] leading-5 font-semibold text-ink">
                    After conversion
                </h3>
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
                <span className="whitespace-nowrap text-[13px] text-ink-muted">
                    {trip?.id ?? "—"} trip type
                </span>
                <span className="flex shrink-0 items-center gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-1.5 py-0.5 text-[13px] font-medium whitespace-nowrap text-ink-soft">
                        <span className="h-1.5 w-1.5 rounded-full bg-ink-muted" aria-hidden="true" />
                        One way
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-line" strokeWidth={2.2} aria-hidden="true" />
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-1.5 py-0.5 text-[13px] font-medium whitespace-nowrap text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                        Two way
                    </span>
                </span>
            </div>

            <div>
                {legs.map((leg) => (
                    <div
                        key={leg.leg}
                        className={cn(
                            "flex items-center gap-3 px-4 py-3",
                            leg.leg === "Leg 2" && "bg-primary-soft",
                        )}
                    >
                        <span
                            className={cn(
                                "inline-flex h-6 shrink-0 items-center rounded-md px-2 text-[11px] font-bold",
                                leg.leg === "Leg 2"
                                    ? "bg-primary text-white"
                                    : "bg-surface-muted text-ink-soft",
                            )}
                        >
                            {leg.leg}
                        </span>

                        <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-[15px] leading-5 font-semibold text-ink">
                                {leg.route}
                            </p>
                            <p className="m-0 mt-0.5 truncate text-[13px] leading-[18px] text-ink-muted">
                                {leg.customer}
                            </p>
                        </div>

                        <span
                            className={cn(
                                "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-semibold",
                                LEG_STATUS_TONES[leg.tone] ?? LEG_STATUS_TONES.info,
                            )}
                        >
                            <span
                                className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    leg.tone === "warning" ? "bg-warning" : "bg-primary",
                                )}
                                aria-hidden="true"
                            />
                            {leg.status}
                        </span>
                    </div>
                ))}
            </div>

            <ul className="m-0 flex list-none flex-col gap-1.5 border-t border-line-soft px-4 py-3">
                {notes.map((note) => (
                    <li
                        key={note}
                        className="relative pl-3 text-[13px] leading-5 text-ink-soft before:absolute before:top-[9px] before:left-0 before:h-1 before:w-1 before:rounded-full before:bg-ink-muted before:content-['']"
                    >
                        {note}
                    </li>
                ))}
            </ul>
        </Card>
    );
}
