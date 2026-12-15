import {
    formatCapacity,
    formatTruckDate,
    formatTruckType,
    getTruckDisplayStatus,
    getTruckStatusAction,
} from "../../utils/trucks";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";

function ExpiryCell({ date, expired }) {
    if (!date) return "—";
    return (
        <span className="whitespace-nowrap">
            <span className={cn(expired && "font-semibold text-danger")}>
                {formatTruckDate(date)}
            </span>
            {expired && (
                <span className="block text-[12px] leading-4 font-medium text-danger">
                    Expired
                </span>
            )}
        </span>
    );
}

/**
 * Trucks table built on the shared DataTable, shaped like the reference
 * page: truck plate + capacity/type, capacity, document expiries
 * (road tax / insurance — the dates the API returns), notes, and the
 * operational status pill. View (and row click) open the detail page
 * (T3); Edit starts the form modal; the status button opens the
 * maintenance/activate dialog; Delete is soft-delete (blocked by the
 * backend while the truck is on an open trip). Callbacks left
 * undefined hide their action (permission gating).
 */
export function TrucksTable({
    trucks,
    emptyLabel = "trucks",
    emptyDescription = "Trucks matching this status will appear here.",
    onView,
    onEdit,
    onStatusAction,
    onDelete,
}) {
    const showActions = Boolean(onView || onEdit || onStatusAction || onDelete);

    const columns = [
        {
            key: "truck",
            header: "Truck",
            render: (truck) => {
                const openTrips = Number(truck.openTrips ?? 0);
                const subtitle = `${formatCapacity(truck.capacityTonnes)} · ${formatTruckType(truck.type)}${
                    openTrips > 0
                        ? ` · ${openTrips} open trip${openTrips === 1 ? "" : "s"}`
                        : ""
                }`;
                return (
                    <div className="min-w-0">
                        <p className="m-0 truncate text-[15px] leading-5 font-semibold text-ink">
                            {truck.truckNo}
                        </p>
                        <p className="m-0 truncate text-[13px] leading-5 text-ink-muted">
                            {subtitle}
                        </p>
                    </div>
                );
            },
        },
        {
            key: "capacityTonnes",
            header: "Capacity",
            className: "whitespace-nowrap tabular-nums",
            render: (truck) => formatCapacity(truck.capacityTonnes),
        },
        {
            key: "roadTaxExpiry",
            header: "Road tax",
            className: "whitespace-nowrap",
            render: (truck) => (
                <ExpiryCell date={truck.roadTaxExpiry} expired={truck.roadTaxExpired} />
            ),
        },
        {
            key: "insuranceExpiry",
            header: "Insurance",
            className: "whitespace-nowrap",
            render: (truck) => (
                <ExpiryCell
                    date={truck.insuranceExpiry}
                    expired={truck.insuranceExpired}
                />
            ),
        },
        {
            key: "notes",
            header: "Notes",
            className: "max-w-[220px]",
            render: (truck) =>
                truck.notes ? (
                    <span className="block truncate" title={truck.notes}>
                        {truck.notes}
                    </span>
                ) : (
                    "—"
                ),
        },
        {
            key: "status",
            header: "Status",
            render: (truck) => {
                const display = getTruckDisplayStatus(truck);
                return (
                    <Pill tone={display?.tone ?? "neutral"}>
                        {display?.label ?? truck.statusLabel ?? truck.status}
                    </Pill>
                );
            },
        },
    ];

    if (showActions) {
        columns.push({
            key: "actions",
            header: "",
            headerClassName: "w-[360px]",
            className: "whitespace-nowrap text-right",
            render: (truck) => {
                const action = getTruckStatusAction(truck);
                const openTrips = Number(truck.openTrips ?? 0);
                return (
                    <div className="flex items-center justify-end gap-1.5">
                        {onView && (
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label={`View ${truck.truckNo}`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onView(truck);
                                }}
                            >
                                View
                            </Button>
                        )}
                        {onEdit && (
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label={`Edit ${truck.truckNo}`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onEdit(truck);
                                }}
                            >
                                Edit
                            </Button>
                        )}
                        {onStatusAction && action && (
                            <Button
                                variant="secondary"
                                size="sm"
                                aria-label={`${action.confirmLabel} ${truck.truckNo}`}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onStatusAction(truck);
                                }}
                            >
                                {action.label}
                            </Button>
                        )}
                        {onDelete && (
                            <Button
                                variant="danger"
                                size="sm"
                                aria-label={`Delete ${truck.truckNo}`}
                                disabled={openTrips > 0}
                                title={
                                    openTrips > 0
                                        ? "This truck is on an open trip"
                                        : undefined
                                }
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onDelete(truck);
                                }}
                            >
                                Delete
                            </Button>
                        )}
                    </div>
                );
            },
        });
    }

    return (
        <DataTable
            columns={columns}
            rows={trucks}
            minWidth={1080}
            rowKey={(truck) => truck.id}
            onRowClick={onView}
            emptyTitle={`No${emptyLabel ? ` ${emptyLabel}` : ""} trucks`}
            emptyDescription={emptyDescription}
        />
    );
}
