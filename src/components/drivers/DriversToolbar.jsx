import { SearchInput } from "../ui/SearchInput";

/**
 * Search for the drivers table. The backend `search` matches name, email
 * and phone; status filtering stays with DriversTabs.
 */
export function DriversToolbar({ search, onSearch, onReset, canReset }) {
    return (
        <div className="mt-4 mb-4 flex flex-col gap-2 rounded-xl border border-line-soft bg-surface p-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="Search name, email or phone"
                label="Search drivers"
                className="sm:min-w-[260px] sm:flex-1"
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
