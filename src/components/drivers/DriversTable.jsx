import {
    formatPodDuration,
    getDriverDisplayStatus,
} from "../../utils/drivers";
import { cn } from "../../utils/cn";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";

/**
 * Drivers table built on the shared DataTable, shaped like the reference
 * page: driver, phone, truck, trips this month, avg POD upload, operational
 * status, and a single View action. Edit / reset password / deactivate live
 * in the detail view (`onView`), not inline here.
 */
export function DriversTable({
    drivers,
    monthLabel = "",
    emptyLabel = "drivers",
    emptyDescription = "Drivers matching this status will appear here.",
    onView,
}) {
    const columns = [
        {
            key: "driver",
            header: "Driver",
            render: (driver) => (
                <div className="flex items-center gap-2.5">
                    <Avatar name={driver.name} size="md" />
                    <div className="min-w-0">
                        <p className="m-0 truncate text-[15px] leading-5 font-semibold text-ink">
                            {driver.name}
                        </p>
                        <p className="m-0 truncate text-[13px] leading-5 text-ink-muted">
                            {driver.email}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            key: "phone",
            header: "Phone",
            className: "whitespace-nowrap",
            render: (driver) => driver.phone ?? "—",
        },
        {
            key: "truckNo",
            header: "Truck",
            className: "whitespace-nowrap font-semibold text-ink",
            render: (driver) => driver.truckNo ?? "—",
        },
        {
            key: "tripsThisMonth",
            header: monthLabel ? `Trips · ${monthLabel}` : "Trips this month",
            className: "whitespace-nowrap tabular-nums",
            render: (driver) =>
                driver.tripsThisMonth === undefined || driver.tripsThisMonth === null
                    ? "—"
                    : driver.tripsThisMonth,
        },
        {
            key: "avgPodUploadMinutes",
            header: "Avg. POD upload",
            className: "whitespace-nowrap tabular-nums",
            render: (driver) => (
                <span
                    className={cn(
                        driver.availability === "pod_pending" &&
                            "font-semibold text-danger",
                    )}
                >
                    {formatPodDuration(driver.avgPodUploadMinutes)}
                </span>
            ),
        },
        {
            key: "status",
            header: "Status",
            render: (driver) => {
                const display = getDriverDisplayStatus(driver);
                return (
                    <Pill tone={display?.tone ?? "neutral"}>
                        {display?.label ?? driver.status}
                    </Pill>
                );
            },
        },
    ];

    if (onView) {
        columns.push({
            key: "view",
            header: "",
            headerClassName: "w-[76px]",
            className: "whitespace-nowrap text-right",
            render: (driver) => (
                <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`View ${driver.name}`}
                    onClick={(event) => {
                        event.stopPropagation();
                        onView(driver);
                    }}
                >
                    View
                </Button>
            ),
        });
    }

    return (
        <DataTable
            columns={columns}
            rows={drivers}
            minWidth={860}
            rowKey={(driver) => driver.id}
            onRowClick={onView}
            rowClassName={(driver) =>
                driver.availability === "pod_pending"
                    ? "bg-danger-soft/40 hover:bg-danger-soft/60"
                    : "hover:bg-surface-subtle"
            }
            emptyTitle={`No${emptyLabel ? ` ${emptyLabel}` : ""} drivers`}
            emptyDescription={emptyDescription}
        />
    );
}
