import { Download, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { NewOrderDialog } from "../../components/orders/NewOrderDialog";
import { OrdersTable } from "../../components/orders/OrdersTable";
import { OrdersTabs } from "../../components/orders/OrdersTabs";
import { OrdersToolbar } from "../../components/orders/OrdersToolbar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { ORDER_TABS } from "../../data/ordersData";
import { resetFilters, selectOrders, setActiveTab, setFilter, setPage, setSearch, setSelectedIds, toggleRowSelection } from "../../store/slices/ordersSlice";
import { downloadOrdersCsv, filterOrders, getCustomerOptions, getOrderTabCounts } from "../../utils/orders";

const PAGE_SIZE = 6;

export function OrdersPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { list, activeTab, search, filters, selectedIds, page } = useSelector(selectOrders);

    const [newOrderOpen, setNewOrderOpen] = useState(false);

    const counts = useMemo(() => getOrderTabCounts(list), [list]);
    const customers = useMemo(() => getCustomerOptions(list), [list]);
    const filtered = useMemo(
        () => filterOrders(list, { tab: activeTab, search, filters }),
        [list, activeTab, search, filters],
    );

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const visibleOrders = filtered.slice(startIndex, startIndex + PAGE_SIZE);

    const allVisibleSelected = visibleOrders.length > 0 && visibleOrders.every((order) => selectedIds.includes(order.id));

    const canReset =
        Boolean(search) ||
        filters.pickupDate !== "this-week" ||
        filters.customer !== "all" ||
        filters.tripType !== "all" ||
        filters.goodsType !== "all";

    const activeTabLabel =
        ORDER_TABS.find((tab) => tab.id === activeTab)?.label.toLowerCase() ??
        "orders";

    const handleToggleAll = () => {
        const visibleIds = visibleOrders.map((order) => order.id);

        if (allVisibleSelected) {
            dispatch(setSelectedIds(selectedIds.filter((id) => !visibleIds.includes(id))));
        } else {
            dispatch(setSelectedIds([...new Set([...selectedIds, ...visibleIds])]));
        }
    };

    const handleExport = () => {
        downloadOrdersCsv(
            filtered,
            `vmg-orders-${activeTab === "all" ? "all" : activeTab}.csv`,
        );
    };

    const handleReset = () => dispatch(resetFilters());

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
                        <Button size="sm" onClick={() => setNewOrderOpen(true)}>
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                            New order
                        </Button>
                    </>
                }
            />

            <OrdersTabs activeTab={activeTab} counts={counts} onChange={(tabId) => dispatch(setActiveTab(tabId))}
            />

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
                        onReview={(order) => navigate(`/orders/${order.id}`)}
                        onReset={handleReset}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[11.5px] text-ink-muted" aria-live="polite">
                            {filtered.length === 0
                                ? `No ${activeTabLabel} orders`
                                : `Showing ${startIndex + 1}–${Math.min(
                                    startIndex + PAGE_SIZE,
                                    filtered.length,
                                )} of ${filtered.length} ${activeTabLabel} orders`}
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
                        />
                    </div>
                </Card>
            </div>

            <NewOrderDialog
                open={newOrderOpen}
                onClose={() => setNewOrderOpen(false)}
                onCreated={(id) => navigate(`/orders/${id}`)}
            />
        </div>
    );
}

export default OrdersPage;
