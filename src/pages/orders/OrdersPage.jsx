import { Download, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { listCustomers } from "../../api/customersApi";
import { NewOrderDialog } from "../../components/orders/NewOrderDialog";
import { OrdersTable } from "../../components/orders/OrdersTable";
import { OrdersTabs } from "../../components/orders/OrdersTabs";
import { OrdersToolbar } from "../../components/orders/OrdersToolbar";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { ORDER_TABS } from "../../data/ordersData";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import {
    bumpRefreshKey,
    fetchOrders,
    resetFilters,
    selectOrders,
    setActiveTab,
    setFilter,
    setPage,
    setPageSize,
    setSearch,
    setSelectedIds,
    toggleRowSelection,
} from "../../store/slices/ordersSlice";
import { downloadOrdersCsv, getOrderTabCounts } from "../../utils/orders";

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

export function OrdersPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { can } = usePermissions();
    const canCreateOrder = can("bookings.create");
    const {
        list,
        meta,
        loading,
        error,
        activeTab,
        search,
        filters,
        selectedIds,
        page,
        pageSize,
        refreshKey,
    } = useSelector(selectOrders);

    // "/orders?new=1" opens the new-order dialog (used from the review screen).
    const [newOrderOpen, setNewOrderOpen] = useState(searchParams.get("new") === "1");
    // Customer dropdown options come from ACTIVE customers (O3 requires an
    // active customerId); falls back to customers on the current page.
    const [customerOptions, setCustomerOptions] = useState([]);

    useEffect(() => {
        let cancelled = false;
        listCustomers({ page: 1, limit: 100, status: "ACTIVE" })
            .then(({ items }) => {
                if (cancelled) return;
                setCustomerOptions(
                    (items ?? []).map((customer) => ({
                        value: customer.id,
                        label: customer.displayName,
                    })),
                );
            })
            .catch((fetchError) => {
                console.error("Failed to fetch customer options:", fetchError);
            });
        return () => {
            cancelled = true;
        };
    }, [refreshKey]);

    const closeNewOrder = () => {
        setNewOrderOpen(false);

        if (searchParams.has("new")) {
            const next = new URLSearchParams(searchParams);
            next.delete("new");
            next.delete("customerId");
            setSearchParams(next, { replace: true });
        }
    };

    // Debounce keystrokes so each pause fetches once, not per character.
    const debouncedSearch = useDebouncedValue(search);

    // O1: one server page per request; meta drives counts + pagination.
    useEffect(() => {
        dispatch(fetchOrders({ search: debouncedSearch }));
    }, [dispatch, activeTab, page, pageSize, filters, debouncedSearch, refreshKey]);

    // Filters can shrink the result below the current page — step back.
    useEffect(() => {
        if (meta && meta.totalPages > 0 && page > meta.totalPages) {
            dispatch(setPage(meta.totalPages));
        }
    }, [dispatch, meta, page]);

    const counts = useMemo(() => getOrderTabCounts(meta?.counts), [meta]);
    const customers = useMemo(() => {
        if (customerOptions.length > 0) return customerOptions;
        const seen = new Map();
        list.forEach((order) => {
            if (order.customerId != null) seen.set(order.customerId, order.customer);
        });
        return [...seen.entries()].map(([value, label]) => ({ value, label }));
    }, [customerOptions, list]);

    const visibleOrders = list;

    const total = meta?.total ?? 0;
    const limit = meta?.limit ?? pageSize;
    const totalPages = Math.max(meta?.totalPages ?? 1, 1);
    const currentPage = Math.min(page, totalPages);
    const startIndex = total === 0 ? 0 : (currentPage - 1) * limit + 1;
    const endIndex = Math.min(currentPage * limit, total);

    const allVisibleSelected =
        visibleOrders.length > 0 &&
        visibleOrders.every((order) => selectedIds.includes(order.id));

    const canReset =
        Boolean(search) || filters.pickupDate !== "all" || filters.customer !== "all";

    const activeTabLabel =
        ORDER_TABS.find((tab) => tab.id === activeTab)?.label.toLowerCase() ?? "orders";

    const handleToggleAll = () => {
        const visibleIds = visibleOrders.map((order) => order.id);

        if (allVisibleSelected) {
            dispatch(setSelectedIds(selectedIds.filter((id) => !visibleIds.includes(id))));
        } else {
            dispatch(setSelectedIds([...new Set([...selectedIds, ...visibleIds])]));
        }
    };

    // Export covers the current server page (the API pages results).
    const handleExport = () => {
        downloadOrdersCsv(
            visibleOrders,
            `vmg-orders-${activeTab === "all" ? "all" : activeTab}.csv`,
        );
    };

    const handleReset = () => dispatch(resetFilters());

    const handlePageSizeChange = (nextPageSize) => {
        if (!nextPageSize || nextPageSize === pageSize) return;
        const firstVisibleIndex = (currentPage - 1) * limit;
        dispatch(setPageSize(nextPageSize));
        dispatch(setPage(Math.floor(firstVisibleIndex / nextPageSize) + 1));
    };

    return (
        <div>
            <PageHeader
                eyebrow="Operations"
                title="Orders"
                description="Bookings requests from the customer app and orders keyed in by planners."
                actions={
                    <>
                        <Button variant="secondary" size="sm" onClick={handleExport}>
                            <Download className="h-3.5 w-3.5" strokeWidth={2} />
                            Export
                        </Button>
                        {canCreateOrder && (
                            <Button size="sm" onClick={() => setNewOrderOpen(true)}>
                                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                                New order
                            </Button>
                        )}
                    </>
                }
            />

            <OrdersTabs
                activeTab={activeTab}
                counts={counts}
                onChange={(tabId) => dispatch(setActiveTab(tabId))}
            />

            {error && (
                <div className="mt-4">
                    <Alert type="error">{error}</Alert>
                </div>
            )}

            <div className="mt-4 flex flex-col gap-3">
                <OrdersToolbar
                    search={search}
                    filters={filters}
                    customers={customers}
                    onSearch={(value) => dispatch(setSearch(value))}
                    onFilter={(name, value) => dispatch(setFilter({ name, value }))}
                    onReset={handleReset}
                    canReset={canReset}
                />

                <Card className="overflow-hidden">
                    <OrdersTable
                        orders={visibleOrders}
                        selectedIds={selectedIds}
                        onToggleRow={(id) => dispatch(toggleRowSelection(id))}
                        onToggleAll={handleToggleAll}
                        onReview={(order) => navigate(`/orders/${order.bookingId ?? order.id}`)}
                        onReset={handleReset}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[11.5px] text-ink-muted" aria-live="polite">
                            {loading
                                ? "Loading orders…"
                                : total === 0
                                  ? `No ${activeTabLabel} orders`
                                  : `Showing ${startIndex}–${endIndex} of ${total} ${activeTabLabel} orders`}
                            {selectedIds.length > 0 && (
                                <span className="ml-2 font-semibold text-primary">
                                    {selectedIds.length} selected
                                </span>
                            )}
                        </p>

                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={(nextPage) => dispatch(setPage(nextPage))}
                            pageSize={pageSize}
                            pageSizeOptions={PAGE_SIZE_OPTIONS}
                            onPageSizeChange={handlePageSizeChange}
                        />
                    </div>
                </Card>
            </div>

            <NewOrderDialog
                open={newOrderOpen}
                initialCustomerId={searchParams.get("customerId")}
                onClose={closeNewOrder}
                onCreated={(id) => {
                    dispatch(bumpRefreshKey());
                    navigate(`/orders/${id}`);
                }}
            />
        </div>
    );
}

export default OrdersPage;
