import { CUSTOMER_DETAIL_TABS } from "../../../data/customersData";
import { FilterTabs } from "../../ui/FilterTabs";

/** Profile · Trips · Invoices · Tickets tabs for a single customer. */
export function CustomerDetailTabs({ activeTab, counts, onChange }) {
    return (
        <FilterTabs
            tabs={CUSTOMER_DETAIL_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.id] ?? undefined,
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Customer detail"
        />
    );
}
