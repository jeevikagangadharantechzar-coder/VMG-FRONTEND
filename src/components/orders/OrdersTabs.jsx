import { ORDER_TABS } from "../../data/ordersData";
import { FilterTabs } from "../ui/FilterTabs";

/** Trip status tabs with live counts. */
export function OrdersTabs({ activeTab, counts, onChange }) {
    return (
        <FilterTabs
            tabs={ORDER_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.id] ?? 0,
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Trip status"
        />
    );
}
