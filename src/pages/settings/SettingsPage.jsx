import { CheckCircle2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { usePermissions } from "../../hooks/usePermissions";
import {
    BillingTab,
    NotificationsTab,
    SalaryFormulaTab,
    SettingsTabs,
    TripRulesTab,
    UsersRolesTab,
} from "../../components/settings";
import { SETTINGS_TABS } from "../../config/settingsTabs";
import { useSettings } from "../../hooks/useSettings";

const TAB_IDS = new Set(SETTINGS_TABS.map((tab) => tab.id));

const DESCRIPTIONS = {
    users: "Users, roles and the business rules the system enforces.",
    trip: "Trip timing, POD rules and the catalogues the system enforces.",
    billing: "Billing defaults, invoice numbering and payment terms.",
    salary: "Salary formula, allowances and payout rules.",
    notifications: "Email and in-app alerts for operational events.",
};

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
                title="Settings"
                description={DESCRIPTIONS[activeTab]}
                actions={
                    <Button
                        type="submit"
                        form="settings-form"
                        size="sm"
                        disabled={!canUpdate || initialLoading}
                    >
                        <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                        Save changes
                    </Button>
                }
            />

            <SettingsTabs activeTab={activeTab} onChange={handleTabChange} />

            {error && (
                <Alert type="error" className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={reload}
                            className="text-[13px] font-semibold text-danger underline underline-offset-2"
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
