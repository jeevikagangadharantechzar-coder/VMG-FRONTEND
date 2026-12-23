import { DISPATCH_TABS } from "../../data/dispatchData";
import { FilterTabs } from "../ui/FilterTabs";

/** Dispatch queue tabs — shared segmented style, counts are live. */
export function DispatchTabs({ activeTab, counts, onChange }) {
    return (
        <FilterTabs
            tabs={DISPATCH_TABS.map((tab) => ({
                ...tab,
                count: counts?.[tab.id],
            }))}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Dispatch queue"
        />
    );
}
