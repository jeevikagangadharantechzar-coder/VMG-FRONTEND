import { useEffect, useRef } from "react";
import {
    ORDER_SOURCE_LABELS,
    ORDER_STATUS_LABELS,
} from "../../data/ordersData";
import { cn } from "../../utils/cn";
import {
    formatOrderLoad,
    formatPickup,
    ORDER_STATUS_TONES,
} from "../../utils/orders";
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
            aria-label={label}
            className="h-3.5 w-3.5 cursor-pointer rounded border-line accent-primary focus:ring-2 focus:ring-primary/25 focus:ring-offset-1"
        />
    );
}

const HEADINGS = [
    "Order",
    "Customer",
    "Pickup",
    "Route",
    "Load",
    "Source",
    "Status",
];

/**
 * Orders table with row selection. Presentational: filtering, selection and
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

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                    <tr className="border-y border-line-soft bg-surface-subtle">
                        <th scope="col" className="w-10 px-4 py-2.5">
                            <SelectionCheckbox
                                checked={allSelected}
                                indeterminate={someSelected}
                                onChange={onToggleAll}
                                label="Select all orders on this page"
                            />
                        </th>
                        {HEADINGS.map((heading) => (
                            <th
                                key={heading}
                                scope="col"
                                className="px-4 py-2.5 text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase"
                            >
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {orders.length === 0 ? (
                        <tr>
                            <td colSpan={HEADINGS.length + 1} className="px-4 py-14 text-center">
                                <p className="m-0 text-[13px] font-semibold text-ink">
                                    No orders match these filters
                                </p>
                                <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                    Try a different status tab, date range or search term.
                                </p>
                                <button
                                    type="button"
                                    onClick={onReset}
                                    className="mt-3 text-[12px] font-semibold text-primary hover:underline"
                                >
                                    Reset filters
                                </button>
                            </td>
                        </tr>
                    ) : (
                        orders.map((order) => {
                            const isSelected = selectedIds.includes(order.id);

                            return (
                                <tr
                                    key={order.id}
                                    className={cn(
                                        "border-b border-line-soft transition-colors last:border-0",
                                        isSelected ? "bg-primary-soft/60" : "hover:bg-surface-subtle",
                                    )}
                                >
                                    <td className="px-4 py-3">
                                        <SelectionCheckbox
                                            checked={isSelected}
                                            onChange={() => onToggleRow(order.id)}
                                            label={`Select ${order.id}`}
                                        />
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-[12px] font-semibold text-ink">
                                            {order.id}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-[12px] text-ink-soft">
                                        {order.customer}
                                    </td>
                                    <td className="px-4 py-3 text-[12px] whitespace-nowrap text-ink-soft">
                                        {formatPickup(order.pickupAt)}
                                    </td>
                                    <td className="px-4 py-3 text-[12px] text-ink-soft">
                                        <span className="whitespace-nowrap">
                                            {order.from}
                                            <span className="mx-1 text-ink-muted">→</span>
                                            {order.to}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-[12px] whitespace-nowrap text-ink-muted">
                                        {formatOrderLoad(order)}
                                    </td>
                                    <td className="px-4 py-3 text-[12px] whitespace-nowrap">
                                        <span className="inline-flex items-center gap-1.5 text-ink-soft">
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
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
                                                {ORDER_STATUS_LABELS[order.status] ?? order.status}
                                            </StatusBadge>
                                            <button
                                                type="button"
                                                onClick={() => onReview(order)}
                                                className="inline-flex h-6 shrink-0 items-center rounded-[5px] border border-primary-border bg-surface px-2 text-[10.5px] font-semibold text-primary transition-colors hover:bg-primary-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                                            >
                                                Review
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}
