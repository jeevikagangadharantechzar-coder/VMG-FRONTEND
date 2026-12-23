import { CUSTOMER_TABS } from "../../data/customersData";
import { FilterTabs } from "../ui/FilterTabs";

/** Customer status tabs with live counts. */
export function CustomersTabs({ activeTab, onChange, counts }) {
    return (
        <FilterTabs
            tabs={CUSTOMER_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.id] ?? tab.count,
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Customer status"
        />
    );
}
