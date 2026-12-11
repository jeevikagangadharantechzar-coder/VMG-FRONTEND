import { useSearchParams } from "react-router-dom";
import { Alert } from "../../components/ui/Alert";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { usePermissions } from "../../hooks/usePermissions";
import { BillingTab } from "../../components/settings/BillingTab";
import { NotificationsTab } from "../../components/settings/NotificationsTab";
import { SalaryFormulaTab } from "../../components/settings/SalaryFormulaTab";
import { SETTINGS_TABS } from "../../config/settingsTabs";
import { SettingsTabs } from "../../components/settings/SettingsTabs";
import { TripRulesTab } from "../../components/settings/TripRulesTab";
import { UsersRolesTab } from "../../components/settings/UsersRolesTab";
import { useSettings } from "../../hooks/useSettings";

const TAB_IDS = new Set(SETTINGS_TABS.map((tab) => tab.id));

export function SettingsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const { can } = usePermissions();
    const { values, loading, error, reload, save } = useSettings();
    const canUpdate = can("settings.update");

    const requestedTab = searchParams.get("tab") ?? "users";
    const activeTab = TAB_IDS.has(requestedTab) ? requestedTab : "users";
    const initialLoading = loading && Object.keys(values).length === 0;

    const handleTabChange = (tabId) => {
        if (tabId === "users") {
            setSearchParams({}, { replace: true });
        } else {
            setSearchParams({ tab: tabId }, { replace: true });
        }
    };

    const shared = { settings: values, loading, onSave: save, };

    return (
        <div>
            <PageHeader
                eyebrow="System"
                title="Settings"
                description="Manage your team, trip rules, billing defaults and notification preferences."
            />

            <SettingsTabs activeTab={activeTab} onChange={handleTabChange} />

            {error && (
                <Alert type="error" className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={reload}
                            className="text-[12px] font-semibold text-danger underline underline-offset-2"
                        >
                            Retry
                        </button>
                    </div>
                </Alert>
            )}

            <div className="mt-5">
                {initialLoading ? (
                    <LoadingBlock label="Loading settings…" />
                ) : (
                    <>
                        {activeTab === "users" && (
                            <UsersRolesTab
                                settings={values}
                                settingsLoading={loading}
                                onSaveSettings={save}
                            />
                        )}
                        {activeTab === "trip" && (
                            <TripRulesTab {...shared} canUpdate={canUpdate} />
                        )}
                        {activeTab === "billing" && (
                            <BillingTab {...shared} canUpdate={canUpdate} />
                        )}
                        {activeTab === "salary" && (
                            <SalaryFormulaTab {...shared} canUpdate={canUpdate} />
                        )}
                        {activeTab === "notifications" && (
                            <NotificationsTab {...shared} canUpdate={canUpdate} />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
