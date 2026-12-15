import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
    listDrivers,
    updateDriverStatus,
} from "../../api/driversApi";
import { DriverFormModal } from "../../components/drivers/DriverFormModal";
import { DriverStatusDialog } from "../../components/drivers/DriverStatusDialog";
import { DriversTable } from "../../components/drivers/DriversTable";
import { DriversTabs } from "../../components/drivers/DriversTabs";
import { DriversToolbar } from "../../components/drivers/DriversToolbar";
import { ResetPasswordModal } from "../../components/settings/users/ResetPasswordModal";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { DRIVER_TABS } from "../../utils/drivers";

// One server page per request; the backend returns meta.total/totalPages
// for the Pagination control (same pattern as Customers).
const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

// Backend validation failures arrive as field errors ("Validation failed"
// + per-field messages); prefer those over the generic message.
function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

export function DriversPage() {
    const { can } = usePermissions();
    // The /users endpoints gate on users.* (user.routes.js), not drivers.*.
    const canCreateDriver = can("users.create");
    const canUpdateDriver = can("users.update");

    const [activeTab, setActiveTab] = useState("all");
    const [drivers, setDrivers] = useState([]);
    const [meta, setMeta] = useState({
        total: 0,
        page: 1,
        limit: DEFAULT_PAGE_SIZE,
    });
    const [tabCounts, setTabCounts] = useState(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [refreshKey, setRefreshKey] = useState(0);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [listError, setListError] = useState("");

    const [driverModal, setDriverModal] = useState({
        open: false,
        mode: "create",
        driver: null,
    });
    const [resetDriver, setResetDriver] = useState(null);
    const [pendingToggle, setPendingToggle] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(false);

    const debouncedSearch = useDebouncedValue(search);
    const searchQuery = debouncedSearch.trim();
    const activeStatus = DRIVER_TABS.find((tab) => tab.id === activeTab)?.status;

    const refresh = () => setRefreshKey((current) => current + 1);

    // Tab badge counts from each status query's meta.total, following the
    // active search so they describe the filtered result set.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const entries = await Promise.all(
                    DRIVER_TABS.map(async (tab) => {
                        const { meta: m } = await listDrivers({
                            page: 1,
                            limit: 1,
                            search: searchQuery,
                            status: tab.status,
                        });
                        return [tab.id, m?.total ?? 0];
                    }),
                );
                if (!cancelled) setTabCounts(Object.fromEntries(entries));
            } catch (error) {
                console.error("Failed to fetch driver counts:", error);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [searchQuery, refreshKey]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const { items, meta: metaData } = await listDrivers({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    status: activeStatus,
                });
                if (cancelled) return;
                setDrivers(items ?? []);
                setMeta(metaData ?? { total: 0, page: 1, limit: pageSize });
                setListError("");
                // Filters/toggles can shrink the result below the current
                // page — step back to the last page that exists.
                if (
                    metaData &&
                    metaData.totalPages > 0 &&
                    page > metaData.totalPages
                ) {
                    setPage(metaData.totalPages);
                }
            } catch (error) {
                console.error("Failed to fetch drivers:", error);
                if (!cancelled) {
                    setDrivers([]);
                    setMeta({ total: 0, page: 1, limit: pageSize });
                    setListError(
                        errorMessage(
                            error,
                            "Could not load drivers. Please try again.",
                        ),
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [activeTab, activeStatus, page, pageSize, searchQuery, refreshKey]);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const handleSearch = (value) => {
        setSearch(value);
        setPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setPage(1);
    };

    const handleDriverSaved = (_driver, message) => {
        toast.success(message);
        // A newly created driver starts ACTIVE — land on that tab so the
        // row is visible instead of a stale filtered view.
        if (driverModal.mode === "create") {
            setActiveTab("active");
            setPage(1);
        }
        refresh();
    };

    // Confirmed from DriverStatusDialog: PATCH the new status, then
    // refetch so counts and the active tab stay accurate.
    const handleConfirmStatusToggle = async (nextStatus) => {
        const driver = pendingToggle;
        if (!driver || statusUpdating) return;
        const isDeactivate = nextStatus === "INACTIVE";
        setStatusUpdating(true);
        try {
            await updateDriverStatus(driver.id, nextStatus);
            setPendingToggle(null);
            refresh();
            toast.success(
                isDeactivate
                    ? `${driver.name} has been deactivated.`
                    : `${driver.name} has been activated.`,
            );
        } catch (error) {
            setPendingToggle(null);
            toast.error(
                errorMessage(
                    error,
                    "Could not update the driver status. Please try again.",
                ),
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    const total = meta.total ?? 0;
    const limit = meta.limit ?? pageSize;
    const totalPages = Math.max(meta.totalPages ?? 1, 1);
    const currentPage = Math.min(page, totalPages);
    const start = total === 0 ? 0 : (currentPage - 1) * limit + 1;
    const end = Math.min(currentPage * limit, total);

    const handlePageSizeChange = (nextPageSize) => {
        if (!nextPageSize || nextPageSize === pageSize) return;
        const firstVisibleIndex = (currentPage - 1) * limit;
        setPageSize(nextPageSize);
        setPage(Math.floor(firstVisibleIndex / nextPageSize) + 1);
    };

    const emptyLabel = searchQuery
        ? "matching"
        : activeTab === "all"
          ? ""
          : activeTab;

    return (
        <div>
            <PageHeader
                eyebrow="Master data"
                title="Drivers"
                description="Driver accounts used for trip assignment and the driver app"
                actions={
                    canCreateDriver && (
                        <Button
                            size="sm"
                            onClick={() =>
                                setDriverModal({
                                    open: true,
                                    mode: "create",
                                    driver: null,
                                })
                            }
                        >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                            Add driver
                        </Button>
                    )
                }
            />

            <DriversTabs
                activeTab={activeTab}
                counts={tabCounts}
                onChange={handleTabChange}
            />

            <DriversToolbar
                search={search}
                onSearch={handleSearch}
                onReset={handleReset}
                canReset={Boolean(search)}
            />

            {listError && (
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    <Alert type="error" className="min-w-0 flex-1">
                        {listError}
                    </Alert>
                    <Button variant="secondary" size="sm" onClick={refresh}>
                        Retry
                    </Button>
                </div>
            )}

            <Card className="overflow-hidden">
                {loading && drivers.length === 0 && !listError ? (
                    <LoadingBlock label="Loading drivers…" />
                ) : (
                    <DriversTable
                        drivers={drivers}
                        emptyLabel={emptyLabel}
                        emptyDescription={
                            searchQuery
                                ? "Try a different search."
                                : "Drivers matching this status will appear here."
                        }
                        onEdit={
                            canUpdateDriver
                                ? (driver) =>
                                      setDriverModal({
                                          open: true,
                                          mode: "edit",
                                          driver,
                                      })
                                : undefined
                        }
                        onResetPassword={
                            canUpdateDriver ? setResetDriver : undefined
                        }
                        onToggleStatus={
                            canUpdateDriver ? setPendingToggle : undefined
                        }
                    />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                    <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                        {total === 0
                            ? "No drivers found"
                            : `Showing ${start}–${end} of ${total} drivers`}
                    </p>

                    <Pagination
                        page={currentPage}
                        totalPages={totalPages}
                        onChange={setPage}
                        pageSize={pageSize}
                        pageSizeOptions={PAGE_SIZE_OPTIONS}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </div>
            </Card>

            {driverModal.open && (
                <DriverFormModal
                    open
                    mode={driverModal.mode}
                    driver={driverModal.driver}
                    onClose={() =>
                        setDriverModal({ open: false, mode: "create", driver: null })
                    }
                    onSaved={handleDriverSaved}
                />
            )}

            {resetDriver && (
                <ResetPasswordModal
                    open
                    user={resetDriver}
                    onClose={() => setResetDriver(null)}
                    onSaved={(message) => toast.success(message)}
                />
            )}

            <DriverStatusDialog
                driver={pendingToggle}
                loading={statusUpdating}
                onClose={() => {
                    if (!statusUpdating) setPendingToggle(null);
                }}
                onConfirm={handleConfirmStatusToggle}
            />
        </div>
    );
}

export default DriversPage;
