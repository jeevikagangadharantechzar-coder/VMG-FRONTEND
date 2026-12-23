import { SETTINGS_TABS } from "../../../config/settingsTabs";
import { FilterTabs } from "../../ui/FilterTabs";

export function SettingsTabs({ activeTab, onChange }) {
    return (
        <FilterTabs
            tabs={SETTINGS_TABS}
            activeTab={activeTab}
            onChange={onChange}
            ariaLabel="Settings sections"
        />
    );
}
