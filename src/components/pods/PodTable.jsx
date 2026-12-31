import { formatDateTime } from "../../utils/orders";
import { POD_WAITING_FOR, endpointTitle } from "../../utils/pods";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";
import { ProgressBar } from "../ui/ProgressBar";

const COLUMNS = [
    {
        key: "trip",
        header: "Trip",
        render: (trip) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-bold whitespace-nowrap text-ink">
                    {trip.bookingCode}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                    {trip.status === "COMPLETED" ? "Completed" : "Delivered"}{" "}
                    {formatDateTime(trip.dates?.completedAt ?? trip.dates?.deliveredAt)}
                </p>
            </div>
        ),
    },
    {
        key: "customer",
        header: "Customer",
        render: (trip) => (
            <p className="m-0 max-w-[180px] text-[12.5px] leading-4 font-semibold text-ink">
                {trip.customer?.displayName ?? "—"}
            </p>
        ),
    },
    {
        key: "route",
        header: "Route",
        render: (trip) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-medium whitespace-nowrap text-ink">
                    {endpointTitle(trip.from)} <span className="text-ink-muted">→</span>{" "}
                    {endpointTitle(trip.to)}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                    {trip.counts?.label}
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
                    {trip.driver?.name ?? "—"}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                    {trip.truckNo ?? "—"}
                </p>
            </div>
        ),
    },
    {
        key: "pods",
        header: "PODs",
        headerClassName: "min-w-[150px]",
        render: (trip) => {
            const pod = trip.pod ?? {};
            const notes = [
                pod.pending && `${pod.pending} to review`,
                pod.rejected && `${pod.rejected} rejected`,
                pod.missing && `${pod.missing} not uploaded`,
            ].filter(Boolean);
            return (
                <div>
                    <p className="m-0 text-[12px] leading-4 font-semibold whitespace-nowrap text-ink">
                        {pod.label ?? "—"}
                    </p>
                    <ProgressBar
                        value={pod.approved ?? 0}
                        max={pod.dropoffs || 1}
                        tone={pod.allApproved ? "success" : "primary"}
                        className="mt-1.5 w-[110px]"
                    />
                    {notes.length > 0 && (
                        <p className="m-0 mt-1 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                            {notes.join(" · ")}
                        </p>
                    )}
                </div>
            );
        },
    },
    {
        key: "status",
        header: "Status",
        render: (trip) => {
            const meta = POD_WAITING_FOR[trip.pod?.waitingFor] ?? POD_WAITING_FOR.DRIVER;
            return <Pill tone={meta.tone}>{meta.label}</Pill>;
        },
    },
    {
        key: "actions",
        header: "",
        headerClassName: "sr-only",
        className: "text-right",
        render: (trip, _index, { onOpen, canVerify }) => {
            const review = canVerify && trip.status === "DELIVERED" && trip.pod?.pending > 0;
            return (
                <Button
                    size="sm"
                    variant={review ? "primary" : "secondary"}
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpen(trip);
                    }}
                    aria-label={`${review ? "Review" : "View"} PODs of ${trip.bookingCode}`}
                >
                    {review ? "Review" : "View"}
                </Button>
            );
        },
    },
];

/** POD review list: one row per trip with its POD progress. */
export function PodTable({ trips, onOpen, canVerify }) {
    return (
        <DataTable
            columns={COLUMNS.map((column) =>
                column.render
                    ? {
                        ...column,
                        render: (trip, index) => column.render(trip, index, { onOpen, canVerify }),
                    }
                    : column,
            )}
            rows={trips}
            rowKey={(trip) => trip.id}
            onRowClick={onOpen}
            minWidth={1000}
            cellClassName="px-4 py-3 align-middle text-[13px]"
            emptyTitle="No trips here"
            emptyDescription="Trips matching this POD status will appear here."
        />
    );
}
