import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { driversApi } from "../../api/driversApi";
import { DriverFormModal } from "../../components/drivers/DriverFormModal";
import { DriversStats } from "../../components/drivers/DriversStats";
import { DriversTable } from "../../components/drivers/DriversTable";
import { DriversTabs } from "../../components/drivers/DriversTabs";
import { DriversToolbar } from "../../components/drivers/DriversToolbar";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { DRIVER_TABS, currentMonthLabel } from "../../utils/drivers";

// One server page per request; the backend returns meta.total/totalPages
// for the Pagination control (same pattern as Customers). The same response
// carries meta.counts (tab badges, following the search) and meta.summary
// (fleet KPI cards), so no extra count requests are needed.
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
    const navigate = useNavigate();
    // The /users endpoints gate on users.* (user.routes.js), not drivers.*.
    const canCreateDriver = can("users.create");

    const [activeTab, setActiveTab] = useState("all");
    const [drivers, setDrivers] = useState([]);
    const [meta, setMeta] = useState({
        total: 0,
        page: 1,
        limit: DEFAULT_PAGE_SIZE,
    });
    const [tabCounts, setTabCounts] = useState(null);
    const [summary, setSummary] = useState(null);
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

    const debouncedSearch = useDebouncedValue(search);
    const searchQuery = debouncedSearch.trim();
    const activeAvailability = DRIVER_TABS.find((tab) => tab.id === activeTab)
        ?.availability;

    const refresh = () => setRefreshKey((current) => current + 1);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const { items, meta: metaData } = await driversApi.listDrivers({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    availability: activeAvailability,
                });
                if (cancelled) return;
                setDrivers(items ?? []);
                setMeta(metaData ?? { total: 0, page: 1, limit: pageSize });
                setTabCounts(metaData?.counts ?? null);
                setSummary(metaData?.summary ?? null);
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
                    setTabCounts(null);
                    setSummary(null);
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
    }, [activeTab, activeAvailability, page, pageSize, searchQuery, refreshKey]);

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
        // A newly created driver starts ACTIVE with no trip — land on
        // "Available" so the row is visible instead of a stale filter.
        if (driverModal.mode === "create") {
            setActiveTab("available");
            setPage(1);
        }
        refresh();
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

    const activeTabLabel = (
        DRIVER_TABS.find((tab) => tab.id === activeTab)?.label ?? ""
    ).toLowerCase();
    const emptyLabel = searchQuery
        ? "matching"
        : activeTab === "all"
          ? ""
          : activeTabLabel;

    return (
        <div>
            <PageHeader
                eyebrow="Master data"
                title="Drivers"
                description="A driver with a pending POD is paused from new assignments until it's uploaded, unless admin approves"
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

            <DriversStats summary={summary} />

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
                        monthLabel={summary?.monthLabel ?? currentMonthLabel()}
                        emptyLabel={emptyLabel}
                        emptyDescription={
                            searchQuery
                                ? "Try a different search."
                                : "Drivers matching this status will appear here."
                        }
                        onView={(driver) => navigate(`/drivers/${driver.id}`)}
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
        </div>
    );
}

export default DriversPage;
