import { TRUCK_TABS } from "../../utils/trucks";
import { FilterTabs } from "../ui/FilterTabs";

/** Truck status tabs with live counts. */
export function TrucksTabs({ activeTab, onChange, counts }) {
    return (
        <FilterTabs
            tabs={TRUCK_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.countKey] ?? 0,
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Truck status"
        />
    );
}
