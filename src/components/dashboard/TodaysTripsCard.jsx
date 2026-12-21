import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatLongDate } from "../../utils/date";
import { Card } from "../ui/Card";
import { DataTable } from "../ui/DataTable";
import { StatusBadge } from "../ui/StatusBadge";

const COLUMNS = [
    {
        key: "time",
        header: "Time",
        className: "text-ink-muted",
        render: (trip) => trip.time,
    },
    {
        key: "id",
        header: "Trip",
        className: "font-semibold text-ink",
        render: (trip) => trip.id,
    },
    {
        key: "customer",
        header: "Customer",
        render: (trip) => trip.customer,
    },
    {
        key: "route",
        header: "Route",
        render: (trip) => trip.route,
    },
    {
        key: "driver",
        header: "Driver",
        render: (trip) => trip.driver,
    },
    {
        key: "status",
        header: "Status",
        render: (trip) => <StatusBadge tone={trip.tone}>{trip.status}</StatusBadge>,
    },
];

// Today's dispatch table.
export function TodaysTripsCard({ trips }) {
    return (
        <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                <div>
                    <h2 className="m-0 font-semibold text-ink">
                        Today&apos;s trips
                    </h2>
                    <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                        Dispatch plan for {formatLongDate()}
                    </p>
                </div>
                <Link
                    to="/dispatch"
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary no-underline hover:underline"
                >
                    View all trips
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
            </div>

            <DataTable
                columns={COLUMNS}
                rows={trips}
                rowKey={(trip) => trip.id}
                minWidth={700}
                headerRowClassName="bg-surface-subtle"
                headCellClassName="px-4 py-2.5 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase sm:px-5"
                cellClassName="px-4 py-2.5 text-[13px] sm:px-5"
                emptyTitle="No trips scheduled for today"
            />
        </Card>
    );
}
