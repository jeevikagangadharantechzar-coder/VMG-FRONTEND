import { formatTruckType } from "../../utils/trucks";
import { SearchInput } from "../ui/SearchInput";
import { Select } from "../ui/Select";

const ALL_TYPES = "all";

/**
 * Search + type filter for the trucks table. The backend `search`
 * matches truck number and notes; `type` is one of the `truck.types`
 * setting codes ("all" sends no param — see api/query.js). Status
 * filtering stays with TrucksTabs.
 */
export function TrucksToolbar({
    search,
    onSearch,
    type,
    onTypeChange,
    truckTypes = [],
    onReset,
    canReset,
}) {
    return (
        <div className="mt-4 mb-4 flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="Search truck number or notes"
                label="Search trucks"
                className="sm:min-w-[260px] sm:flex-1"
            />

            <Select
                label="Truck type"
                value={type}
                onChange={(event) => onTypeChange(event.target.value)}
                options={[
                    { value: ALL_TYPES, label: "All types" },
                    ...truckTypes.map((code) => ({
                        value: code,
                        label: formatTruckType(code),
                    })),
                ]}
                className="sm:w-[180px]"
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
