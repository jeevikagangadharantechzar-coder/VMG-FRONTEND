import { DRIVER_TABS } from "../../utils/drivers";
import { FilterTabs } from "../ui/FilterTabs";

/** Driver status tabs with live counts. */
export function DriversTabs({ activeTab, onChange, counts }) {
    return (
        <FilterTabs
            tabs={DRIVER_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.id] ?? 0,
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Driver status"
        />
    );
}
