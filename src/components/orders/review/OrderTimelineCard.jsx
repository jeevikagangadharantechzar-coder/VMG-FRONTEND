import { formatDateTime } from "../../../utils/orders";
import { cn } from "../../../utils/cn";
import { Card } from "../../ui/Card";

/**
 * Audit history for one booking (backend `timeline`: every BookingEvent with
 * its status, note, actor and timestamp). This is the raw event log — the
 * compact done/current/upcoming progress steps live in OrderStatusCard.
 *
 * Consecutive repeats of the same event (e.g. clicking "Confirm price"
 * twice with the price unchanged) are collapsed into a single row; the
 * backend also guards against logging no-change price confirms.
 */
export function OrderTimelineCard({ events = [] }) {
    const rows = [];
    for (const event of events) {
        const previous = rows[rows.length - 1];
        const sameAsPrevious =
            previous &&
            previous.statusLabel === event.statusLabel &&
            previous.note === event.note &&
            previous.by?.name === event.by?.name;
        if (sameAsPrevious) {
            previous.at = event.at; // keep the most recent occurrence
        } else {
            rows.push({ ...event, by: event.by ? { ...event.by } : event.by });
        }
    }

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4 sm:px-5">
                <h2 className="m-0 text-[15px] font-semibold text-ink">Trip timeline</h2>
                <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                    Every status change, price update and edit on this trip
                </p>
            </div>

            {rows.length === 0 ? (
                <p className="m-0 px-4 py-4 text-[13px] text-ink-muted sm:px-5">
                    No activity yet.
                </p>
            ) : (
                <ol className="m-0 flex max-h-[420px] list-none flex-col overflow-y-auto p-0 py-2">
                    {rows.map((event, index) => {
                        const isLast = index === rows.length - 1;
                        const isFirst = index === 0;
                        return (
                            <li
                                key={`${event.at}-${event.statusLabel}-${event.note ?? ""}-${index}`}
                                className="relative flex gap-3 px-4 py-2.5 sm:px-5"
                            >
                                {!isLast && (
                                    <span
                                        className="absolute top-[30px] bottom-0 left-[25px] w-px bg-line-soft sm:left-[29px]"
                                        aria-hidden="true"
                                    />
                                )}
                                <span
                                    className={cn(
                                        "relative z-10 mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border",
                                        isFirst
                                            ? "border-primary bg-primary"
                                            : "border-line bg-surface",
                                    )}
                                    aria-hidden="true"
                                >
                                    {isFirst && (
                                        <span className="h-[6px] w-[6px] rounded-full bg-white" />
                                    )}
                                </span>

                                <div className="min-w-0 flex-1">
                                    <p className="m-0 text-[13px] leading-[18px] font-semibold text-ink">
                                        {event.note || event.statusLabel}
                                    </p>
                                    <p className="m-0 mt-0.5 text-[12px] leading-[16px] text-ink-muted">
                                        {[
                                            event.statusLabel,
                                            event.by?.name,
                                            event.at ? formatDateTime(event.at) : "",
                                        ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </Card>
    );
}
