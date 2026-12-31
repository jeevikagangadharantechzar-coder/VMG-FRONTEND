import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { billingApi } from "../../api/billingApi";
import { BillingSummaryCards } from "../../components/billing/BillingSummaryCards";
import { InvoiceTable } from "../../components/billing/InvoiceTable";
import { PaymentsTable } from "../../components/billing/PaymentsTable";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { UnderlineTabs } from "../../components/ui/UnderlineTabs";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { LEDGER_TABS, billingErrorMessage, formatMoney } from "../../utils/billing";

const PAGE_SIZE = 25;

const HINTS = {
    unpaid: "Issued invoices with a balance, earliest due date first.",
    overdue: "Past the due date and not fully paid. Follow up with the customer.",
    paid: "Fully paid invoices.",
    void: "Cancelled invoices. Their numbers stay used.",
    all: "Every invoice, drafts included.",
    payments: "Money received, newest first.",
};

export function InvoicesPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    // Finance may record payments without seeing every billing screen.
    const canSeeInvoices = can("invoices.view");

    const [tab, setTab] = useState(canSeeInvoices ? "unpaid" : "payments");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search.trim());
    const [page, setPage] = useState(1);
    const [retryKey, setRetryKey] = useState(0);

    const [summary, setSummary] = useState(null);
    const [result, setResult] = useState({ items: [], meta: null, tab: null });
    const [counts, setCounts] = useState({});
    const [loadedKey, setLoadedKey] = useState(null);
    const [loadError, setLoadError] = useState("");
    const requestKey = `${tab}|${debouncedSearch}|${page}|${retryKey}`;
    const loading = loadedKey !== requestKey;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const params = { search: debouncedSearch, page, limit: PAGE_SIZE };
                const [nextSummary, next] = await Promise.all([
                    canSeeInvoices ? billingApi.summary() : null,
                    tab === "payments" ? billingApi.listPayments(params) : billingApi.listInvoices({ ...params, tab }),
                ]);
                if (cancelled) return;
                setSummary(nextSummary);
                setResult({ ...next, tab });
                if (next.meta?.counts) setCounts(next.meta.counts);
                setLoadError("");
            } catch (error) {
                if (!cancelled) setLoadError(billingErrorMessage(error, "Could not load the invoices."));
            } finally {
                if (!cancelled) setLoadedKey(requestKey);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [tab, debouncedSearch, page, retryKey, canSeeInvoices, requestKey]);

    const changeTab = (next) => {
        setTab(next);
        setPage(1);
    };
    const tabs = canSeeInvoices ? LEDGER_TABS : LEDGER_TABS.filter((t) => t.id === "payments");
    const activeTab = tab;
    // Rows of the previous tab are not shown in the new tab's table.
    const rows = result.tab === activeTab ? result.items : [];

    const total = result.meta?.total ?? 0;

    return (
        <div>
            <PageHeader
                eyebrow="Finance"
                title="Invoices & payments"
                description="Issued invoices and what customers still owe. Open an invoice to record a payment, email it again or print it."
            />

            <div className="flex flex-col gap-4">
                {canSeeInvoices && <BillingSummaryCards summary={summary} />}

                {loadError && (
                    <div className="flex flex-wrap items-center gap-3">
                        <Alert type="error" className="min-w-0 flex-1">
                            {loadError}
                        </Alert>
                        <Button variant="secondary" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
                            Retry
                        </Button>
                    </div>
                )}

                <div>
                    <UnderlineTabs tabs={tabs} activeTab={activeTab} counts={counts} onChange={changeTab} label="Invoices" />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <p className="m-0 text-[12px] text-ink-muted">{HINTS[activeTab]}</p>
                        <SearchInput
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder={activeTab === "payments" ? "Search reference, invoice, customer" : "Search invoice, customer or trip"}
                            label="Search invoices"
                            className="w-full sm:w-[280px]"
                        />
                    </div>
                </div>

                <Card className="overflow-hidden">
                    {loading && !rows.length ? (
                        <p className="m-0 px-4 py-10 text-center text-[13px] text-ink-muted" aria-live="polite">
                            Loading…
                        </p>
                    ) : activeTab === "payments" ? (
                        <PaymentsTable
                            payments={rows}
                            onOpen={(p) => canSeeInvoices && navigate(`/billing/invoices/${p.invoiceId}`)}
                        />
                    ) : (
                        <InvoiceTable invoices={rows} onOpen={(inv) => navigate(`/billing/invoices/${inv.id}`)} />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                            {activeTab === "payments"
                                ? `${total} payment${total === 1 ? "" : "s"} · ${formatMoney(result.meta?.amount ?? 0)}`
                                : `${total} invoice${total === 1 ? "" : "s"}`}
                        </p>
                        <Pagination page={page} totalPages={result.meta?.totalPages || 1} onChange={setPage} />
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default InvoicesPage;
