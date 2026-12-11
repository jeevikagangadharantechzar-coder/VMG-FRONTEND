import { SearchInput } from "../ui/SearchInput";
import { Select } from "../ui/Select";

const PICKUP_OPTIONS = [
    { value: "this-week", label: "This week" },
    { value: "today", label: "Today" },
    { value: "this-month", label: "This month" },
    { value: "all", label: "Any date" },
];

const TRIP_TYPE_OPTIONS = [
    { value: "all", label: "All" },
    { value: "1 way", label: "1 way" },
    { value: "2 way", label: "2 way" },
];

const GOODS_TYPE_OPTIONS = [
    { value: "all", label: "All" },
    { value: "Pallet", label: "Pallet" },
    { value: "Bag", label: "Bag" },
    { value: "Loose", label: "Loose" },
];

// Search + dropdown filters for the orders table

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
        ...customers.map((customer) => ({ value: customer, label: customer })),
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

            <Select
                id="trip-type"
                label="Trip type"
                prefix="Trip type"
                value={filters.tripType}
                onChange={(event) => onFilter("tripType", event.target.value)}
                options={TRIP_TYPE_OPTIONS}
                className="sm:w-[145px]"
            />

            <Select
                id="goods-type"
                label="Goods type"
                prefix="Goods type"
                value={filters.goodsType}
                onChange={(event) => onFilter("goodsType", event.target.value)}
                options={GOODS_TYPE_OPTIONS}
                className="sm:w-[155px]"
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
