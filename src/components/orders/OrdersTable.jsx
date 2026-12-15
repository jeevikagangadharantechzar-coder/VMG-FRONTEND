import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
    ORDER_SOURCE_LABELS,
    ORDER_STATUS_LABELS,
} from "../../data/ordersData";
import {
    formatOrderLoad,
    formatPickup,
    formatStopSummary,
    formatStopsList,
    getOrderDestinations,
    getOrderPickups,
    ORDER_STATUS_TONES,
} from "../../utils/orders";
import { DataTable } from "../ui/DataTable";
import { StatusBadge } from "../ui/StatusBadge";

function SelectionCheckbox({ checked, indeterminate = false, onChange, label }) {
    const inputRef = useRef(null);

    useEffect(() => {
        if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
        <input
            ref={inputRef}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            onClick={(event) => event.stopPropagation()}
            aria-label={label}
            className="h-3.5 w-3.5 cursor-pointer rounded border-line accent-primary focus:ring-2 focus:ring-primary/25 focus:ring-offset-1"
        />
    );
}

// Route param is the backend booking id (bookingId), not the display code
// (TRP-…), matching the Review button's navigation in OrdersPage.
function orderPath(order) {
    const target = order.bookingId ?? order.id;
    return target ? `/orders/${target}` : null;
}

/**
 * Orders table built on the shared DataTable. Filtering, selection and
 * pagination state are owned by the page/Redux slice.
 */
export function OrdersTable({
    orders,
    selectedIds,
    onToggleRow,
    onToggleAll,
    onReview,
    onReset,
}) {
    const allSelected =
        orders.length > 0 && orders.every((order) => selectedIds.includes(order.id));
    const someSelected =
        !allSelected && orders.some((order) => selectedIds.includes(order.id));

    const columns = [
        {
            key: "select",
            header: (
                <SelectionCheckbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={onToggleAll}
                    label="Select all orders on this page"
                />
            ),
            headerClassName: "w-10",
            className: "w-10",
            render: (order) => (
                <SelectionCheckbox
                    checked={selectedIds.includes(order.id)}
                    onChange={() => onToggleRow(order.id)}
                    label={`Select ${order.id}`}
                />
            ),
        },
        {
            key: "id",
            header: "Order",
            className: "whitespace-nowrap font-semibold text-ink",
            render: (order) => {
                const path = orderPath(order);
                return path ? (
                    <Link
                        to={path}
                        aria-label={`View order ${order.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="text-ink no-underline transition-colors hover:text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    >
                        {order.id}
                    </Link>
                ) : (
                    order.id
                );
            },
        },
        {
            key: "customer",
            header: "Customer",
            render: (order) => (
                <span className="block max-w-40 truncate" title={order.customer}>
                    {order.customer}
                </span>
            ),
        },
        {
            key: "pickup",
            header: "Pickup",
            className: "whitespace-nowrap",
            render: (order) => formatPickup(order.pickupAt),
        },
        {
            key: "route",
            header: "Route",
            render: (order) => (
                <span
                    className="block max-w-60 truncate"
                    title={`${formatStopsList(getOrderPickups(order))} → ${formatStopsList(getOrderDestinations(order))}`}
                >
                    {formatStopSummary(getOrderPickups(order))}
                    <span className="mx-1 text-ink-muted">→</span>
                    {formatStopSummary(getOrderDestinations(order))}
                </span>
            ),
        },
        {
            key: "tripType",
            header: "Trip type",
            className: "whitespace-nowrap",
            render: (order) => (
                <span className="inline-flex items-center rounded-full border border-line-soft bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                    {order.tripType ?? "1 way"}
                </span>
            ),
        },
        {
            key: "load",
            header: "Load",
            className: "whitespace-nowrap text-ink-muted",
            render: (order) => formatOrderLoad(order),
        },
        {
            key: "source",
            header: "Source",
            className: "whitespace-nowrap",
            render: (order) => (
                <span className="inline-flex items-center gap-1.5">
                    <span
                        className={
                            order.source === "App"
                                ? "h-1.5 w-1.5 rounded-full bg-primary"
                                : "h-1.5 w-1.5 rounded-full bg-warning"
                        }
                        aria-hidden="true"
                    />
                    {ORDER_SOURCE_LABELS[order.source] ?? order.source}
                </span>
            ),
        },
        {
            key: "status",
            header: "Status",
            className: "whitespace-nowrap",
            render: (order) => {
                // Review is only needed while the order is New (PENDING_REVIEW);
                // later stages are opened via the order id / row click.
                const needsReview = order.apiStatus
                    ? order.apiStatus === "PENDING_REVIEW"
                    : order.status === "new";
                return (
                    <div className="flex items-center gap-2">
                        <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
                            {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </StatusBadge>
                        {needsReview && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onReview(order);
                                }}
                                className="inline-flex h-6 shrink-0 items-center rounded-[5px] border border-primary-border bg-surface px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                            >
                                Review
                            </button>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <DataTable
            columns={columns}
            rows={orders}
            rowKey={(order) => order.id}
            onRowClick={onReview}
            minWidth={900}
            cellClassName="px-3 py-3.5 text-[15px]"
            headCellClassName="px-3 py-2.5 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase"
            headerRowClassName="bg-surface-subtle"
            rowClassName={(order) =>
                selectedIds.includes(order.id)
                    ? "bg-primary-soft/60 hover:bg-primary-soft/70"
                    : "hover:bg-surface-subtle"
            }
            emptyTitle="No orders match these filters"
            emptyDescription="Try a different status tab, date range or search term."
            emptyAction={
                <button
                    type="button"
                    onClick={onReset}
                    className="text-[12px] font-semibold text-primary hover:underline"
                >
                    Reset filters
                </button>
            }
        />
    );
}
