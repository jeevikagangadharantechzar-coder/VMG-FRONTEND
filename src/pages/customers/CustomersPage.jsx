import { Plus, Upload } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PageHeader } from "../../components/ui/PageHeader";
import { customersApi } from "../../api/customersApi";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { useRouteNoticeToast } from "../../hooks/useRouteNoticeToast";
import { CustomerStatusToggleDialog } from "../../components/customers/CustomerStatusToggleDialog";
import { CustomersTable } from "../../components/customers/CustomersTable";
import { CustomersTabs } from "../../components/customers/CustomersTabs";
import { CustomersToolbar } from "../../components/customers/CustomersToolbar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Pagination } from "../../components/ui/Pagination";
import {
    FALLBACK_REGISTRATION_OPTIONS,
    normalizeRegistrationOptions,
} from "../../utils/customerForm";

// UI tab id <-> API status. `all` sends no status so the backend returns every
// customer, including REJECTED ones.
const TAB_TO_STATUS = {
    all: undefined,
    active: "ACTIVE",
    pending: "PENDING_APPROVAL",
    rejected: "REJECTED",
    inactive: "INACTIVE",
};
const STATUS_TO_TAB = {
    ACTIVE: "active",
    PENDING_APPROVAL: "pending",
    REJECTED: "rejected",
    INACTIVE: "inactive",
};

// One server page per request (C8 `limit`); the backend returns the rest
// as meta.total/totalPages for the Pagination control. The count starts at
// 10 and is changeable from the footer's "Rows per page" dropdown
// (PAGE_SIZE_OPTIONS, all within the backend's limit cap of 100).
const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

// Unset filter value: `toQuery` drops "all", so no param is sent.
const ALL = "all";

// Transform a C8 list item to the shape CustomersTable expects.
// `id` stays the backend numeric id (routes are /customers/:id and the
// backend idParam is a positive number); `customerCode` (CID00006) is what
// the Customer ID column displays.
function transformCustomer(item) {
    const status = STATUS_TO_TAB[item.status] ?? (item.status ?? "").toLowerCase();
    return {
        id: item.id,
        customerCode: item.customerCode,
        // Pending registrations open the approval page, not the detail page.
        approvalId: status === "pending" ? item.id : undefined,
        name: item.displayName,
        branch: item.branchName ?? item.city ?? "",
        type: item.type ?? "",
        billing: item.billingCycle ?? "",
        contact: item.email ?? "—",
        outstanding: null, // the customers list API does not return outstanding amounts
        status,
        // Raw API status (ACTIVE | INACTIVE | ...) — `status` maps REJECTED
        // onto "inactive", and only true INACTIVE rows may be re-activated.
        apiStatus: item.status ?? null,
    };
}

export function CustomersPage() {
    const { can } = usePermissions();
    const canCreateCustomer = can("customers.create");
    // PATCH /customers/:id/status requires customers.update (backend C15).
    const canUpdateCustomer = can("customers.update");
    // POST /customers/:id/notify requires customers.approve.
    const canNotifyCustomer = can("customers.approve");
    const [activeTab, setActiveTab] = useState("all");
    const navigate = useNavigate();
    // One-shot toast for notices handed over via navigate(state)
    // (e.g. after creating a customer or approving a registration).
    useRouteNoticeToast();

    const [customers, setCustomers] = useState([]);
    const [meta, setMeta] = useState({
        total: 0,
        page: 1,
        limit: DEFAULT_PAGE_SIZE,
    });
    const [tabCounts, setTabCounts] = useState(null);
    const [page, setPage] = useState(1);
    // Rows per page, picked from the footer dropdown.
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    // Bumped after a status toggle so list + counts refetch server-side
    // (a local row removal would leave the page short and counts stale).
    const [refreshKey, setRefreshKey] = useState(0);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState({
        type: ALL,
        zone: ALL,
        state: ALL,
    });
    // Zone/state dropdown values come from registration-options (seeded
    // fallbacks until it resolves, same lists the backend validates).
    const [filterOptions, setFilterOptions] = useState({
        zones: FALLBACK_REGISTRATION_OPTIONS.zones,
        states: FALLBACK_REGISTRATION_OPTIONS.states,
    });

    // Debounce keystrokes so each pause fetches once, not per character.
    const debouncedSearch = useDebouncedValue(search);
    const searchQuery = debouncedSearch.trim();
    // Activate/Deactivate: the row awaiting confirmation and request flag.
    const [pendingToggle, setPendingToggle] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(false);

    // Zone/state dropdown lists from the backend, with seeded fallbacks.
    useEffect(() => {
        let cancelled = false;
        customersApi.getRegistrationOptions()
            .then((data) => {
                if (cancelled || !data) return;
                const next = normalizeRegistrationOptions(data);
                setFilterOptions({ zones: next.zones, states: next.states });
            })
            .catch((error) => {
                console.error("Failed to fetch customer filter options:", error);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Tab badge counts come from each status query's meta.total (C8),
    // following the active search/filters so they describe the
    // filtered result set, not the whole customer base.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const entries = await Promise.all(
                    Object.entries(TAB_TO_STATUS).map(async ([tab, status]) => {
                        const { meta: m } = await customersApi.listCustomers({
                            page: 1,
                            limit: 1,
                            search: searchQuery,
                            status,
                            type: filters.type,
                            zone: filters.zone,
                            state: filters.state,
                        });
                        return [tab, m?.total ?? 0];
                    }),
                );
                if (!cancelled) setTabCounts(Object.fromEntries(entries));
            } catch (error) {
                console.error("Failed to fetch customer counts:", error);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [searchQuery, filters.type, filters.zone, filters.state, refreshKey]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const { items, meta: metaData } = await customersApi.listCustomers({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    status: TAB_TO_STATUS[activeTab],
                    type: filters.type,
                    zone: filters.zone,
                    state: filters.state,
                });
                if (cancelled) return;
                setCustomers((items ?? []).map(transformCustomer));
                setMeta(
                    metaData ?? { total: 0, page: 1, limit: pageSize },
                );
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
                console.error("Failed to fetch customers:", error);
                if (!cancelled) {
                    setCustomers([]);
                    setMeta({ total: 0, page: 1, limit: pageSize });
                }
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [
        activeTab,
        page,
        pageSize,
        searchQuery,
        filters.type,
        filters.zone,
        filters.state,
        refreshKey,
    ]);

    // Every filter change starts again from the first page.
    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setPage(1);
    };

    const handleSearch = (value) => {
        setSearch(value);
        setPage(1);
    };

    const handleFilter = (name, value) => {
        setFilters((current) => {
            const next = { ...current, [name]: value };
            // The backend ANDs zone+state and every state belongs to one
            // zone, so drop a state the new zone no longer contains.
            if (
                name === "zone" &&
                value !== ALL &&
                next.state !== ALL &&
                !filterOptions.states.some(
                    (state) =>
                        state.value === next.state &&
                        (!state.zone || state.zone === value),
                )
            ) {
                next.state = ALL;
            }
            return next;
        });
        setPage(1);
    };

    const handleResetFilters = () => {
        setSearch("");
        setFilters({ type: ALL, zone: ALL, state: ALL });
        setPage(1);
    };

    const hasActiveFilters =
        Boolean(searchQuery) ||
        filters.type !== ALL ||
        filters.zone !== ALL ||
        filters.state !== ALL;

    // Confirmed from CustomerStatusToggleDialog: PATCH the new status, then
    // refetch — the row leaves this tab, the next row fills the page, and
    // the counts/page clamping all follow from the fresh meta.
    const handleConfirmStatusToggle = async (nextStatus) => {
        const customer = pendingToggle;
        if (!customer || statusUpdating) return;
        const isDeactivate = nextStatus === "INACTIVE";
        setStatusUpdating(true);
        try {
            await customersApi.updateCustomerStatus(customer.id, nextStatus);
            setPendingToggle(null);
            setRefreshKey((current) => current + 1);
            toast.success(
                isDeactivate
                    ? `${customer.name} has been deactivated.`
                    : `${customer.name} has been activated.`,
            );
        } catch (error) {
            setPendingToggle(null);
            toast.error(
                error?.message ||
                    "Could not update the customer status. Please try again.",
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    // Re-send the pending-approval notification (e.g. rows flipped to pending
    // directly in the DB never notified anyone at registration time).
    const handleNotifyCustomer = async (customer) => {
        try {
            await customersApi.notifyCustomer(customer.id);
            toast.success(`Notification sent to admins for ${customer.name}.`);
        } catch (error) {
            toast.error(error?.message || "Could not notify admins. Please try again.");
        }
    };

    const emptyLabel =
        hasActiveFilters || activeTab === "all"
            ? "matching"
            : activeTab === "pending"
              ? "pending approval"
              : activeTab;

    const total = meta.total ?? 0;
    const limit = meta.limit ?? pageSize;
    const totalPages = Math.max(meta.totalPages ?? 1, 1);
    const currentPage = Math.min(page, totalPages);
    const start = total === 0 ? 0 : (currentPage - 1) * limit + 1;
    const end = Math.min(currentPage * limit, total);

    // Rows-per-page dropdown: refetch with the new limit, landing on the
    // page that still shows the first row visible right now (e.g. page 3
    // at 10/page starts at row 21, so 5/page lands on page 5).
    const handlePageSizeChange = (nextPageSize) => {
        if (!nextPageSize || nextPageSize === pageSize) return;
        const firstVisibleIndex = (currentPage - 1) * limit;
        setPageSize(nextPageSize);
        setPage(Math.floor(firstVisibleIndex / nextPageSize) + 1);
    };

    return (
        <div>
            <PageHeader
                eyebrow="Master data"
                title="Customers"
                description="Companies registered through the customer app or added by admin"
                actions={
                    <>
                        <Button variant="secondary" size="sm">
                            <Upload className="h-3.5 w-3.5" strokeWidth={2.2} />
                            Import
                        </Button>
                        {canCreateCustomer && (
                            <Button size="sm" to="/customers/new">
                                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                                Add customer
                            </Button>
                        )}
                    </>
                }
            />

            <CustomersTabs
                activeTab={activeTab}
                counts={tabCounts}
                onChange={handleTabChange}
            />

            <CustomersToolbar
                search={search}
                filters={filters}
                zones={filterOptions.zones}
                states={filterOptions.states}
                onSearch={handleSearch}
                onFilter={handleFilter}
                onReset={handleResetFilters}
                canReset={
                    Boolean(search) ||
                    filters.type !== ALL ||
                    filters.zone !== ALL ||
                    filters.state !== ALL
                }
            />

            <Card className="overflow-hidden">
                <CustomersTable
                    customers={customers}
                    emptyLabel={emptyLabel}
                    emptyDescription={
                        hasActiveFilters
                            ? "Try a different search or filter."
                            : undefined
                    }
                    onToggleStatus={
                        canUpdateCustomer ? setPendingToggle : undefined
                    }
                    onNotify={canNotifyCustomer ? handleNotifyCustomer : undefined}
                    onOpen={(customer) =>
                        navigate(
                            customer.approvalId
                                ? `/customers/approvals/${customer.approvalId}`
                                : `/customers/${customer.id}`,
                        )
                    }
                />

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                    <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                        {total === 0
                            ? `No ${emptyLabel} customers`
                            : `Showing ${start}–${end} of ${total} customers`}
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

            <CustomerStatusToggleDialog
                customer={pendingToggle}
                loading={statusUpdating}
                onClose={() => {
                    if (!statusUpdating) setPendingToggle(null);
                }}
                onConfirm={handleConfirmStatusToggle}
            />
        </div>
    );
}

export default CustomersPage;
