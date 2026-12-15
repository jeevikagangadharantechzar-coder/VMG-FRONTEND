import { SearchInput } from "../ui/SearchInput";
import { Select } from "../ui/Select";

// Type values are the backend enum (customer.validator.js `list`);
// "all" is the unset sentinel dropped by api/query.js `toQuery`.
const TYPE_OPTIONS = [
    { value: "all", label: "All types" },
    { value: "COMPANY", label: "Company" },
    { value: "INDIVIDUAL", label: "Individual" },
];

// Search + dropdown filters for the customers table. Status filtering
// stays with CustomersTabs; these map to the C8 `type`/`zone`/`state`
// query params (the backend ANDs them, so a state outside the chosen
// zone can never match — the state list narrows to the chosen zone).
export function CustomersToolbar({
    search,
    filters,
    zones,
    states,
    onSearch,
    onFilter,
    onReset,
    canReset,
}) {
    const zoneOptions = [
        { value: "all", label: "All zones" },
        ...(zones ?? []),
    ];
    const visibleStates =
        filters.zone === "all"
            ? (states ?? [])
            : (states ?? []).filter(
                  (state) => !state.zone || state.zone === filters.zone,
              );
    const stateOptions = [
        { value: "all", label: "All states" },
        ...visibleStates,
    ];

    return (
        <div className="mt-4 mb-4 flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="Search name, customer ID, email or city"
                label="Search customers"
                className="sm:min-w-[260px] sm:flex-1"
            />

            <Select
                id="customer-type-filter"
                label="Customer type"
                prefix="Type"
                value={filters.type}
                onChange={(event) => onFilter("type", event.target.value)}
                options={TYPE_OPTIONS}
                className="sm:w-[170px]"
            />

            <Select
                id="customer-zone-filter"
                label="Zone"
                prefix="Zone"
                value={filters.zone}
                onChange={(event) => onFilter("zone", event.target.value)}
                options={zoneOptions}
                className="sm:w-[180px]"
            />

            <Select
                id="customer-state-filter"
                label="State"
                prefix="State"
                value={filters.state}
                onChange={(event) => onFilter("state", event.target.value)}
                options={stateOptions}
                className="sm:w-[190px]"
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
