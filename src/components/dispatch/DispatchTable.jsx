import { DISPATCH_STATUS } from "../../data/dispatchData";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";
import { ProgressBar } from "../ui/ProgressBar";

const WINDOW_TEXT_TONES = {
    primary: "text-primary",
    warning: "text-warning",
    danger: "text-danger",
    success: "text-success",
};

const COLUMNS = [
    {
        key: "trip",
        header: "Trip",
        render: (trip) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-bold whitespace-nowrap text-ink">
                    {trip.id}
                </p>
                {/* Real bookings have a single code (no separate order id). */}
                {trip.orderId && trip.orderId !== trip.id && (
                    <p className="m-0 mt-0.5 text-[11.5px] leading-4 text-ink-muted">
                        {trip.orderId}
                    </p>
                )}
            </div>
        ),
    },
    {
        key: "customer",
        header: "Customer",
        render: (trip) => (
            <p className="m-0 max-w-[160px] text-[12.5px] leading-4 font-semibold text-ink">
                {trip.customer}
            </p>
        ),
    },
    {
        key: "route",
        header: "Route & pickup",
        render: (trip) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-medium whitespace-nowrap text-ink">
                    {trip.from} <span className="text-ink-muted">→</span> {trip.to}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                    {trip.pickup}
                </p>
            </div>
        ),
    },
    {
        key: "driver",
        header: "Driver & truck",
        render: (trip) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-semibold whitespace-nowrap text-ink">
                    {trip.driver}
                </p>
                <p
                    className={`m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap ${
                        trip.status === "rejected" ? "text-danger" : "text-ink-muted"
                    }`}
                >
                    {trip.truckNote}
                </p>
            </div>
        ),
    },
    {
        key: "window",
        header: "Response window (3 h)",
        headerClassName: "min-w-[170px]",
        render: (trip) => (
            <div>
                <p
                    className={`m-0 text-[12px] leading-4 font-semibold whitespace-nowrap ${
                        WINDOW_TEXT_TONES[trip.window.tone] ?? "text-ink-muted"
                    }`}
                >
                    {trip.window.label}
                </p>
                {trip.window.tone === "success" ? (
                    <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                        {trip.confirmedNote}
                    </p>
                ) : (
                    <ProgressBar
                        value={trip.window.progress}
                        tone={trip.window.tone === "success" ? "success" : trip.window.tone}
                        className="mt-1.5 w-[88px]"
                    />
                )}
            </div>
        ),
    },
    {
        key: "status",
        header: "Status",
        render: (trip) => {
            const meta = DISPATCH_STATUS[trip.status] ?? DISPATCH_STATUS.awaiting;
            return <Pill tone={meta.tone}>{meta.label}</Pill>;
        },
    },
    {
        key: "actions",
        header: "",
        headerClassName: "sr-only",
        className: "text-right",
        render: (trip, _index, { onReassign, onRemind, onView, remindingId, openingId }) => {
            if (trip.status === "rejected") {
                return (
                    <Button
                        size="sm"
                        onClick={() => onReassign(trip)}
                        loading={openingId === trip.bookingId}
                        disabled={openingId != null}
                        aria-label={`Reassign ${trip.id}`}
                    >
                        Reassign
                    </Button>
                );
            }

            if (trip.status === "unassigned") {
                // Priced on Trips, not yet assigned — assignment lives here.
                return (
                    <Button
                        size="sm"
                        onClick={() => onReassign(trip)}
                        loading={openingId === trip.bookingId}
                        disabled={openingId != null}
                        aria-label={`Assign ${trip.id}`}
                    >
                        Assign
                    </Button>
                );
            }

            if (trip.status === "confirmed") {
                return (
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onView?.(trip)}
                        aria-label={`View ${trip.id}`}
                    >
                        View
                    </Button>
                );
            }

            const label = trip.remindedAt ? "Remind again" : "Remind";

            return (
                <Button
                    variant="secondary"
                    size="sm"
                    loading={remindingId === trip.bookingId}
                    disabled={remindingId != null}
                    onClick={() => onRemind?.(trip)}
                    aria-label={`${label}: ${trip.driver}, ${trip.id}`}
                >
                    {label}
                </Button>
            );
        },
    },
];

/** Dispatch queue table with response-window timers and row actions. */
export function DispatchTable({ trips, ...actions }) {
    return (
        <DataTable
            columns={COLUMNS.map((column) =>
                column.render
                    ? {
                        ...column,
                        render: (trip, index) => column.render(trip, index, actions),
                    }
                    : column,
            )}
            rows={trips}
            rowKey={(trip) => trip.id}
            minWidth={1040}
            cellClassName="px-4 py-3 align-middle text-[13px]"
            rowClassName={(trip) =>
                trip.status === "rejected"
                    ? "bg-warning-soft/50 hover:bg-warning-soft/70"
                    : "hover:bg-surface-subtle"
            }
            emptyTitle="No trips in this queue"
            emptyDescription="Trips matching this dispatch status will appear here."
        />
    );
}
