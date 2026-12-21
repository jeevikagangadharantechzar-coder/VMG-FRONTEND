import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { settingsApi } from "../../api/settingsApi";
import { trucksApi } from "../../api/trucksApi";
import { TruckDeleteDialog } from "../../components/trucks/TruckDeleteDialog";
import { TruckFormModal } from "../../components/trucks/TruckFormModal";
import { TruckStatusDialog } from "../../components/trucks/TruckStatusDialog";
import { TrucksStats } from "../../components/trucks/TrucksStats";
import { TrucksTable } from "../../components/trucks/TrucksTable";
import { TrucksTabs } from "../../components/trucks/TrucksTabs";
import { TrucksToolbar } from "../../components/trucks/TrucksToolbar";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import {
    DEFAULT_TRUCK_TYPES,
    TRUCK_TABS,
    normalizeTruckTypes,
    summarizeTrucks,
} from "../../utils/trucks";

// One server page per request; the backend returns meta.total/totalPages
// for the Pagination control (same pattern as Drivers/Customers). The
// same response carries meta.counts per status for the tab badges. The
// stat cards need the fleet-wide In use / Available split, so they are
// computed from a separate unfiltered fetch of every truck (pages of
// 100) that only reruns when the fleet changes, not on search/filter.
const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];
const SUMMARY_PAGE_SIZE = 100;

// Backend validation failures arrive as field errors ("Validation failed"
// + per-field messages); prefer those over the generic message.
function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

const ALL_TYPES = "all";

export function TrucksPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    const canCreateTruck = can("trucks.create");
    const canUpdateTruck = can("trucks.update");
    const canDeleteTruck = can("trucks.delete");
    const canViewSettings = can("settings.view");

    const [activeTab, setActiveTab] = useState("all");
    const [trucks, setTrucks] = useState([]);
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
    const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
    const [loading, setLoading] = useState(true);
    const [listError, setListError] = useState("");

    // Type codes come from the `truck.types` setting (the same list the
    // backend validates against); seeded defaults until/unless it loads.
    // Reading settings needs settings.view — without it the defaults stay.
    const [truckTypes, setTruckTypes] = useState(DEFAULT_TRUCK_TYPES);

    const [truckModal, setTruckModal] = useState({
        open: false,
        mode: "create",
        truck: null,
    });
    const [pendingStatusTruck, setPendingStatusTruck] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [pendingDeleteTruck, setPendingDeleteTruck] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const debouncedSearch = useDebouncedValue(search);
    const searchQuery = debouncedSearch.trim();
    const activeStatus = TRUCK_TABS.find((tab) => tab.id === activeTab)?.status;

    const refresh = () => setRefreshKey((current) => current + 1);

    useEffect(() => {
        if (!canViewSettings) return undefined;
        let cancelled = false;
        settingsApi.getGroupedSettings()
            .then((grouped) => {
                if (cancelled) return;
                setTruckTypes(
                    normalizeTruckTypes(grouped?.truck?.["truck.types"]),
                );
            })
            .catch((error) => {
                console.error("Failed to fetch truck types:", error);
            });
        return () => {
            cancelled = true;
        };
    }, [canViewSettings]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const { items, meta: metaData } = await trucksApi.listTrucks({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    status: activeStatus,
                    type: typeFilter,
                });
                if (cancelled) return;
                setTrucks(items ?? []);
                setMeta(metaData ?? { total: 0, page: 1, limit: pageSize });
                setTabCounts(metaData?.counts ?? null);
                setListError("");
                // Filters/status changes can shrink the result below the
                // current page — step back to the last page that exists.
                if (
                    metaData &&
                    metaData.totalPages > 0 &&
                    page > metaData.totalPages
                ) {
                    setPage(metaData.totalPages);
                }
            } catch (error) {
                console.error("Failed to fetch trucks:", error);
                if (!cancelled) {
                    setTrucks([]);
                    setMeta({ total: 0, page: 1, limit: pageSize });
                    setTabCounts(null);
                    setListError(
                        errorMessage(
                            error,
                            "Could not load trucks. Please try again.",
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
    }, [activeTab, activeStatus, page, pageSize, searchQuery, typeFilter, refreshKey]);

    // Fleet-wide totals for the stat cards (unfiltered, so they do not
    // move while searching). Page through the fleet at the backend's
    // limit cap; a failure just leaves the previous/"—" values.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const first = await trucksApi.listTrucks({
                    page: 1,
                    limit: SUMMARY_PAGE_SIZE,
                });
                const total = first.meta?.total ?? first.items?.length ?? 0;
                const totalPages = Math.max(
                    first.meta?.totalPages ?? 1,
                    1,
                );
                const rest =
                    totalPages > 1
                        ? await Promise.all(
                              Array.from(
                                  { length: totalPages - 1 },
                                  (_, index) =>
                                      trucksApi.listTrucks({
                                          page: index + 2,
                                          limit: SUMMARY_PAGE_SIZE,
                                      }),
                              ),
                          )
                        : [];
                if (cancelled) return;
                const allItems = [
                    ...(first.items ?? []),
                    ...rest.flatMap((result) => result.items ?? []),
                ];
                setSummary(summarizeTrucks(allItems, total));
            } catch (error) {
                console.error("Failed to fetch truck summary:", error);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [refreshKey]);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const handleSearch = (value) => {
        setSearch(value);
        setPage(1);
    };

    const handleTypeFilter = (value) => {
        setTypeFilter(value);
        setPage(1);
    };

    const handleReset = () => {
        setSearch("");
        setTypeFilter(ALL_TYPES);
        setPage(1);
    };

    const handleTruckSaved = (_truck, message) => {
        toast.success(message);
        // A newly added truck starts ACTIVE — reset to "All" with no
        // search/type filter so the row is visible instead of hidden
        // behind a stale filter.
        if (truckModal.mode === "create") {
            setActiveTab("all");
            setSearch("");
            setTypeFilter(ALL_TYPES);
            setPage(1);
        }
        refresh();
    };

    // Confirmed from TruckStatusDialog: PATCH the new status, then
    // refetch — the row may leave this tab and the counts/cards follow
    // from the fresh meta.
    const handleConfirmStatus = async (nextStatus) => {
        const truck = pendingStatusTruck;
        if (!truck || statusUpdating) return;
        setStatusUpdating(true);
        try {
            await trucksApi.updateTruckStatus(truck.id, nextStatus);
            setPendingStatusTruck(null);
            refresh();
            toast.success(
                nextStatus === "MAINTENANCE"
                    ? `${truck.truckNo} is now under maintenance.`
                    : nextStatus === "INACTIVE"
                      ? `${truck.truckNo} has been deactivated.`
                      : `${truck.truckNo} is active again.`,
            );
        } catch (error) {
            setPendingStatusTruck(null);
            toast.error(
                errorMessage(
                    error,
                    "Could not update the truck status. Please try again.",
                ),
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    const handleConfirmDelete = async () => {
        const truck = pendingDeleteTruck;
        if (!truck || deleting) return;
        setDeleting(true);
        try {
            await trucksApi.deleteTruck(truck.id);
            setPendingDeleteTruck(null);
            refresh();
            toast.success(`${truck.truckNo} deleted.`);
        } catch (error) {
            setPendingDeleteTruck(null);
            toast.error(
                errorMessage(
                    error,
                    "Could not delete this truck. Please try again.",
                ),
            );
        } finally {
            setDeleting(false);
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

    const hasActiveFilters = Boolean(searchQuery) || typeFilter !== ALL_TYPES;
    const activeTabLabel = (
        TRUCK_TABS.find((tab) => tab.id === activeTab)?.label ?? ""
    ).toLowerCase();
    const emptyLabel = hasActiveFilters
        ? "matching"
        : activeTab === "all"
          ? ""
          : activeTabLabel;

    return (
        <div>
            <PageHeader
                eyebrow="Master data"
                title="Trucks"
                description="Fleet available for assignment. Match truck capacity to the booking tonnage."
                actions={
                    canCreateTruck && (
                        <Button
                            size="sm"
                            onClick={() =>
                                setTruckModal({
                                    open: true,
                                    mode: "create",
                                    truck: null,
                                })
                            }
                        >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                            Add truck
                        </Button>
                    )
                }
            />

            <TrucksStats summary={summary} />

            <TrucksTabs
                activeTab={activeTab}
                counts={tabCounts}
                onChange={handleTabChange}
            />

            <TrucksToolbar
                search={search}
                onSearch={handleSearch}
                type={typeFilter}
                onTypeChange={handleTypeFilter}
                truckTypes={truckTypes}
                onReset={handleReset}
                canReset={Boolean(search) || typeFilter !== ALL_TYPES}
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
                {loading && trucks.length === 0 && !listError ? (
                    <LoadingBlock label="Loading trucks…" />
                ) : (
                    <TrucksTable
                        trucks={trucks}
                        emptyLabel={emptyLabel}
                        emptyDescription={
                            hasActiveFilters
                                ? "Try a different search or filter."
                                : "Trucks matching this status will appear here."
                        }
                        onView={(truck) => navigate(`/trucks/${truck.id}`)}
                        onEdit={
                            canUpdateTruck
                                ? (truck) =>
                                      setTruckModal({
                                          open: true,
                                          mode: "edit",
                                          truck,
                                      })
                                : undefined
                        }
                        onStatusAction={
                            canUpdateTruck ? setPendingStatusTruck : undefined
                        }
                        onDelete={canDeleteTruck ? setPendingDeleteTruck : undefined}
                    />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                    <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                        {total === 0
                            ? "No trucks found"
                            : `Showing ${start}–${end} of ${total} trucks`}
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

            {truckModal.open && (
                <TruckFormModal
                    open
                    mode={truckModal.mode}
                    truck={truckModal.truck}
                    truckTypes={truckTypes}
                    onClose={() =>
                        setTruckModal({ open: false, mode: "create", truck: null })
                    }
                    onSaved={handleTruckSaved}
                />
            )}

            {pendingStatusTruck && (
                <TruckStatusDialog
                    truck={pendingStatusTruck}
                    loading={statusUpdating}
                    onClose={() => {
                        if (!statusUpdating) setPendingStatusTruck(null);
                    }}
                    onConfirm={handleConfirmStatus}
                />
            )}

            {pendingDeleteTruck && (
                <TruckDeleteDialog
                    truck={pendingDeleteTruck}
                    loading={deleting}
                    onClose={() => {
                        if (!deleting) setPendingDeleteTruck(null);
                    }}
                    onConfirm={handleConfirmDelete}
                />
            )}
        </div>
    );
}

export default TrucksPage;
