import { SearchInput } from "../ui/SearchInput";
import { Select } from "../ui/Select";

const PICKUP_OPTIONS = [
    { value: "all", label: "Any date" },
    { value: "today", label: "Today" },
    { value: "this-week", label: "This week" },
    { value: "this-month", label: "This month" },
];

// Search + dropdown filters for the orders table. All values are sent to
// O1 (GET /bookings): search text, pickup date range (from/to) and
// customerId. The backend list has no trip-type/goods-type params, so
// those filters are not offered here.
export function OrdersToolbar({
    search,
    filters,
    customers,
    onSearch,
    onFilter,
    onReset,
    canReset,
}) {
    const customerOptions = [
        { value: "all", label: "All" },
        ...customers.map((customer) => ({
            value: String(customer.value),
            label: customer.label,
        })),
    ];

    return (
        <div className="flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="Search order ID, customer or location"
                label="Search orders"
                className="sm:min-w-[260px] sm:flex-1"
            />

            <Select
                id="pickup-date"
                label="Pickup date"
                prefix="Pickup date"
                value={filters.pickupDate}
                onChange={(event) => onFilter("pickupDate", event.target.value)}
                options={PICKUP_OPTIONS}
                className="sm:w-[190px]"
            />

            <Select
                id="customer"
                label="Customer"
                prefix="Customer"
                value={filters.customer}
                onChange={(event) => onFilter("customer", event.target.value)}
                options={customerOptions}
                className="sm:w-[210px]"
            />

            {canReset && (
                <button
                    type="button"
                    onClick={onReset}
                    className="h-9 shrink-0 px-1 text-[11.5px] font-semibold text-primary hover:underline"
                >
                    Reset
                </button>
            )}
        </div>
    );
}
