import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { billingApi } from "../../api/billingApi";
import { BillingSummaryCards } from "../../components/billing/BillingSummaryCards";
import { InvoiceTable } from "../../components/billing/InvoiceTable";
import { UnbilledCustomerCard } from "../../components/billing/UnbilledCustomerCard";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchInput } from "../../components/ui/SearchInput";
import { UnderlineTabs } from "../../components/ui/UnderlineTabs";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { useNotifications } from "../../notifications/NotificationsContext.js";
import { billingErrorMessage } from "../../utils/billing";

const TABS = [
    { id: "unbilled", label: "Trips to invoice" },
    { id: "draft", label: "Draft invoices" },
];

export function BillingPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    const canCreate = can("invoices.create");
    const notifications = useNotifications();

    const [tab, setTab] = useState("unbilled");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search.trim());
    const [reloadKey, setReloadKey] = useState(0);
    const reload = () => setReloadKey((key) => key + 1);

    const [summary, setSummary] = useState(null);
    const [unbilled, setUnbilled] = useState({ customers: [], meta: null });
    const [drafts, setDrafts] = useState({ items: [], meta: null });
    const [loaded, setLoaded] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [selected, setSelected] = useState(() => new Set());
    const [creatingFor, setCreatingFor] = useState(null);
    const [confirmGenerate, setConfirmGenerate] = useState(false);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [nextSummary, nextUnbilled, nextDrafts] = await Promise.all([
                    billingApi.summary(),
                    billingApi.unbilled({ search: debouncedSearch }),
                    billingApi.listInvoices({ tab: "draft", search: debouncedSearch, limit: 100 }),
                ]);
                if (cancelled) return;
                setSummary(nextSummary);
                setUnbilled(nextUnbilled);
                setDrafts(nextDrafts);
                setLoadError("");
                // Keep only ticks of trips that are still waiting.
                const still = new Set(nextUnbilled.customers.flatMap((group) => group.trips.map((trip) => trip.id)));
                setSelected((current) => new Set([...current].filter((id) => still.has(id))));
            } catch (error) {
                if (!cancelled) setLoadError(billingErrorMessage(error, "Could not load billing."));
            } finally {
                if (!cancelled) setLoaded(true);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [debouncedSearch, reloadKey]);

    const toggle = (id) =>
        setSelected((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const toggleAll = (group, on) =>
        setSelected((current) => {
            const next = new Set(current);
            group.trips.forEach((trip) => (on ? next.add(trip.id) : next.delete(trip.id)));
            return next;
        });

    const createDraft = async (group, trips) => {
        setCreatingFor(group.customer.id);
        try {
            const response = await billingApi.createInvoice({
                customerId: group.customer.id,
                bookingIds: trips.map((trip) => trip.id),
            });
            toast.success(response?.message ?? "Draft invoice created");
            notifications?.refresh?.();
            navigate(`/billing/invoices/${response.data.id}`);
        } catch (error) {
            toast.error(billingErrorMessage(error, "Could not create the invoice."));
            reload();
        } finally {
            setCreatingFor(null);
        }
    };

    const generateAll = async () => {
        setGenerating(true);
        try {
            const response = await billingApi.generateDrafts();
            toast.success(response?.message ?? "Draft invoices created");
            setConfirmGenerate(false);
            setTab("draft");
            notifications?.refresh?.();
            reload();
        } catch (error) {
            toast.error(billingErrorMessage(error, "Could not create the drafts."));
        } finally {
            setGenerating(false);
        }
    };

    const tripCount = unbilled.meta?.trips ?? 0;
    const counts = { unbilled: tripCount, draft: drafts.meta?.total ?? 0 };

    return (
        <div>
            <PageHeader
                eyebrow="Finance"
                title="Billing"
                description="Completed trips (POD approved) waiting to be invoiced, grouped by customer. Create a draft, check it, then issue and send it. Payments are recorded on Invoices & payments."
                actions={
                    canCreate && (
                        <Button onClick={() => setConfirmGenerate(true)} disabled={!tripCount}>
                            Create drafts for all
                        </Button>
                    )
                }
            />

            {!loaded ? (
                <LoadingBlock label="Loading billing…" />
            ) : (
                <div className="flex flex-col gap-4">
                    {loadError && (
                        <div className="flex flex-wrap items-center gap-3">
                            <Alert type="error" className="min-w-0 flex-1">
                                {loadError}
                            </Alert>
                            <Button variant="secondary" size="sm" onClick={reload}>
                                Retry
                            </Button>
                        </div>
                    )}

                    <BillingSummaryCards summary={summary} />

                    <div>
                        <UnderlineTabs tabs={TABS} activeTab={tab} counts={counts} onChange={setTab} label="Billing" />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <p className="m-0 text-[12px] text-ink-muted">
                                {tab === "unbilled"
                                    ? "Oldest completed trips first. Each customer's billing cycle and invoice frequency are shown on its card."
                                    : "Drafts have no invoice number yet. Open one to edit it, then issue it."}
                            </p>
                            <SearchInput
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search customer or trip"
                                label="Search billing"
                                className="w-full sm:w-[260px]"
                            />
                        </div>
                    </div>

                    {tab === "unbilled" ? (
                        unbilled.customers.length ? (
                            <div className="flex flex-col gap-3">
                                {unbilled.meta?.truncated && (
                                    <Alert type="warning">Showing the oldest 500 trips. Search a customer to see the rest.</Alert>
                                )}
                                {unbilled.customers.map((group) => (
                                    <UnbilledCustomerCard
                                        key={group.customer.id}
                                        group={group}
                                        selected={selected}
                                        onToggle={toggle}
                                        onToggleAll={toggleAll}
                                        onCreate={createDraft}
                                        creating={creatingFor === group.customer.id}
                                        canCreate={canCreate}
                                    />
                                ))}
                            </div>
                        ) : (
                            <Card className="px-4 py-12 text-center">
                                <p className="m-0 text-[13px] font-semibold text-ink">Nothing to invoice</p>
                                <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                    A trip shows here once it is completed (every POD approved).
                                </p>
                            </Card>
                        )
                    ) : (
                        <Card className="overflow-hidden">
                            <InvoiceTable
                                invoices={drafts.items}
                                onOpen={(inv) => navigate(`/billing/invoices/${inv.id}`)}
                                emptyTitle="No draft invoices"
                                emptyDescription="Create one from the Trips to invoice tab."
                            />
                        </Card>
                    )}
                </div>
            )}

            <ConfirmDialog
                open={confirmGenerate}
                onClose={() => setConfirmGenerate(false)}
                onConfirm={generateAll}
                loading={generating}
                tone="primary"
                title="Create draft invoices for all?"
                confirmLabel="Create drafts"
            >
                {`${tripCount === 1 ? "1 trip" : `${tripCount} trips`} will be put on draft invoices, following each customer's invoice frequency (one invoice per trip, or one for all its trips). Nothing is sent: check the drafts, then issue them.`}
            </ConfirmDialog>
        </div>
    );
}

export default BillingPage;
