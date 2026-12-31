import { ArrowLeft, Pencil, Printer, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { billingApi } from "../../api/billingApi";
import { DraftInvoiceEditor } from "../../components/billing/DraftInvoiceEditor";
import { InvoiceDocument } from "../../components/billing/InvoiceDocument";
import { PaymentDialog } from "../../components/billing/PaymentDialog";
import { VoidInvoiceDialog } from "../../components/billing/VoidInvoiceDialog";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { Pill } from "../../components/ui/Pill";
import { usePermissions } from "../../hooks/usePermissions";
import { useNotifications } from "../../notifications/NotificationsContext.js";
import { INVOICE_STATE, PAYMENT_METHODS, billingErrorMessage, formatDay, formatMoney } from "../../utils/billing";
import { formatDateTime } from "../../utils/orders";

const METHOD_LABELS = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]));

function Activity({ invoice }) {
    const rows = [
        ["Created", formatDateTime(invoice.createdAt)],
        invoice.issuedAt && ["Issued", formatDateTime(invoice.issuedAt)],
        invoice.sentAt && ["Emailed", `${formatDateTime(invoice.sentAt)} · ${invoice.sentTo}`],
        invoice.paidAt && ["Fully paid", formatDateTime(invoice.paidAt)],
        invoice.voidedAt && ["Voided", `${formatDateTime(invoice.voidedAt)} · ${invoice.voidReason}`],
    ].filter(Boolean);
    return (
        <Card className="p-4 sm:p-5">
            <h2 className="m-0 text-[15px] font-bold text-ink">Activity</h2>
            <dl className="m-0 mt-2">
                {rows.map(([label, value]) => (
                    <div key={label} className="flex gap-3 py-1 text-[12.5px]">
                        <dt className="w-[78px] shrink-0 text-ink-muted">{label}</dt>
                        <dd className="m-0 min-w-0 break-words text-ink">{value}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}

export function InvoiceDetailPage() {
    const { invoiceId } = useParams();
    const navigate = useNavigate();
    const { can } = usePermissions();
    const notifications = useNotifications();

    const [invoice, setInvoice] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [loadKey, setLoadKey] = useState(0);
    const [loaded, setLoaded] = useState(false);

    const [busy, setBusy] = useState(""); // which action is running
    const [paymentDialog, setPaymentDialog] = useState(null); // { payment? }
    const [removePayment, setRemovePayment] = useState(null);
    const [voidOpen, setVoidOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const next = await billingApi.getInvoice(invoiceId);
                if (cancelled) return;
                setInvoice(next);
                setLoadError("");
            } catch (error) {
                if (!cancelled) setLoadError(billingErrorMessage(error, "Could not load the invoice."));
            } finally {
                if (!cancelled) setLoaded(true);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [invoiceId, loadKey]);

    // Runs an action, shows the server's message and takes the fresh invoice it returns.
    const run = async (name, action, { fallback, after } = {}) => {
        setBusy(name);
        try {
            const response = await action();
            if (response?.data?.items) setInvoice(response.data); // delete returns no invoice
            const warn = response?.data?.emailed === false;
            (warn ? toast.warning : toast.success)(response?.message ?? "Saved");
            notifications?.refresh?.();
            after?.(response);
            return true;
        } catch (error) {
            toast.error(billingErrorMessage(error, fallback ?? "Something went wrong."));
            setLoadKey((key) => key + 1); // it may have changed meanwhile
            return false;
        } finally {
            setBusy("");
        }
    };

    const backTo = invoice?.status === "DRAFT" ? "/billing" : "/invoices";
    const backLink = (
        <Link
            to={backTo}
            className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted transition-colors hover:text-primary print:hidden"
        >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {invoice?.status === "DRAFT" ? "Billing" : "Invoices & payments"}
        </Link>
    );

    if (!loaded) return <LoadingBlock label="Loading invoice…" />;
    if (!invoice) {
        return (
            <div>
                {backLink}
                <Alert type="error">{loadError || "Invoice not found."}</Alert>
            </div>
        );
    }

    const meta = INVOICE_STATE[invoice.state] ?? INVOICE_STATE.UNPAID;
    const isDraft = invoice.status === "DRAFT";
    const isIssued = invoice.status === "ISSUED";
    const isVoid = invoice.status === "VOID";
    const working = Boolean(busy);
    const canEditPayments = can("payments.update") && !isVoid;

    return (
        <div>
            {backLink}

            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between print:hidden">
                <div className="min-w-0">
                    <p className="m-0 mb-1 text-[11px] font-bold tracking-[0.09em] text-primary uppercase">Invoice</p>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="m-0 text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-ink">
                            {invoice.invoiceNo ?? "Draft invoice"}
                        </h1>
                        <Pill tone={meta.tone}>{invoice.stateLabel}</Pill>
                    </div>
                    <p className="m-0 mt-1 text-[13.5px] text-ink-muted">
                        {invoice.customer?.displayName} · {formatMoney(invoice.total, invoice.currency)}
                        {!isDraft && !isVoid && ` · balance ${formatMoney(invoice.balance, invoice.currency)}`}
                        {invoice.daysOverdue > 0 && ` · ${invoice.daysOverdue} days overdue`}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {!isDraft && (
                        <Button variant="secondary" onClick={() => window.print()}>
                            <Printer className="h-4 w-4" strokeWidth={2} />
                            Print / PDF
                        </Button>
                    )}
                    {isDraft && can("invoices.delete") && (
                        <Button variant="danger" onClick={() => setDeleteOpen(true)} disabled={working}>
                            Delete draft
                        </Button>
                    )}
                    {isIssued && can("invoices.delete") && invoice.amountPaid === 0 && (
                        <Button variant="danger" onClick={() => setVoidOpen(true)} disabled={working}>
                            Void
                        </Button>
                    )}
                    {isIssued && can("payments.create") && (
                        <Button variant="secondary" onClick={() => setPaymentDialog({})} disabled={working}>
                            Record payment
                        </Button>
                    )}
                    {isDraft && can("invoices.update") && (
                        <Button
                            variant={can("invoices.send") ? "secondary" : "primary"}
                            onClick={() => run("issue", () => billingApi.issueInvoice(invoice.id), { fallback: "Could not issue the invoice." })}
                            loading={busy === "issue"}
                            disabled={working}
                        >
                            Issue
                        </Button>
                    )}
                    {!isVoid && can("invoices.send") && (
                        <Button
                            onClick={() => run("send", () => billingApi.sendInvoice(invoice.id), { fallback: "Could not send the invoice." })}
                            loading={busy === "send"}
                            disabled={working}
                        >
                            {isDraft ? "Issue & email" : invoice.sentAt ? "Email again" : "Email to customer"}
                        </Button>
                    )}
                </div>
            </div>

            {isVoid && (
                <Alert type="warning" className="mb-4 print:hidden">
                    Voided: {invoice.voidReason}. Its trips can be invoiced again from Billing.
                </Alert>
            )}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <InvoiceDocument invoice={invoice} />

                <div className="flex flex-col gap-4 print:hidden">
                    {isDraft && can("invoices.update") && (
                        <DraftInvoiceEditor
                            key={`${invoice.items.map((item) => `${item.id}:${item.amount}`).join()}|${invoice.notes}|${invoice.creditTermsDays}`}
                            invoice={invoice}
                            saving={busy === "save"}
                            onSave={(body) => run("save", () => billingApi.updateInvoice(invoice.id, body), { fallback: "Could not save the draft." })}
                        />
                    )}

                    {!isDraft && (
                        <Card className="p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="m-0 text-[15px] font-bold text-ink">Payments</h2>
                                <p className="m-0 text-[12.5px] font-semibold text-ink">
                                    {formatMoney(invoice.amountPaid, invoice.currency)} of {formatMoney(invoice.total, invoice.currency)}
                                </p>
                            </div>
                            {invoice.payments.length === 0 ? (
                                <p className="m-0 mt-2 text-[12.5px] text-ink-muted">No payment recorded yet.</p>
                            ) : (
                                <ul className="m-0 mt-2 flex list-none flex-col p-0">
                                    {invoice.payments.map((payment) => (
                                        <li key={payment.id} className="flex items-start gap-2 border-b border-line-soft py-2.5 last:border-0">
                                            <div className="min-w-0 flex-1">
                                                <p className="m-0 text-[13px] font-semibold text-ink">
                                                    {formatMoney(payment.amount, invoice.currency)}
                                                    <span className="ml-1.5 text-[12px] font-normal text-ink-muted">
                                                        {METHOD_LABELS[payment.method] ?? payment.method}
                                                    </span>
                                                </p>
                                                <p className="m-0 text-[11.5px] text-ink-muted">
                                                    {formatDay(payment.paidAt)}
                                                    {payment.reference ? ` · ${payment.reference}` : ""}
                                                    {payment.recordedBy ? ` · by ${payment.recordedBy.name}` : ""}
                                                </p>
                                                {payment.note && <p className="m-0 text-[11.5px] text-ink-soft">{payment.note}</p>}
                                            </div>
                                            {canEditPayments && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPaymentDialog({ payment })}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-surface-muted hover:text-ink"
                                                        aria-label="Edit payment"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setRemovePayment(payment)}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger"
                                                        aria-label="Remove payment"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                                                    </button>
                                                </>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    )}

                    <Activity invoice={invoice} />
                </div>
            </div>

            {paymentDialog && (
                <PaymentDialog
                    invoice={invoice}
                    payment={paymentDialog.payment}
                    saving={busy === "payment"}
                    onClose={() => setPaymentDialog(null)}
                    onSave={async (body) => {
                        const ok = await run(
                            "payment",
                            () =>
                                paymentDialog.payment
                                    ? billingApi.updatePayment(paymentDialog.payment.id, body)
                                    : billingApi.addPayment(invoice.id, body),
                            { fallback: "Could not save the payment." },
                        );
                        if (ok) setPaymentDialog(null);
                    }}
                />
            )}

            <ConfirmDialog
                open={Boolean(removePayment)}
                onClose={() => setRemovePayment(null)}
                onConfirm={async () => {
                    const ok = await run("remove-payment", () => billingApi.removePayment(removePayment.id), { fallback: "Could not remove the payment." });
                    if (ok) setRemovePayment(null);
                }}
                loading={busy === "remove-payment"}
                title="Remove this payment?"
                confirmLabel="Remove payment"
            >
                {removePayment &&
                    `${formatMoney(removePayment.amount, invoice.currency)} on ${formatDay(removePayment.paidAt)} will be removed and the balance goes up again.`}
            </ConfirmDialog>

            <ConfirmDialog
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
                onConfirm={() =>
                    run("delete", () => billingApi.deleteInvoice(invoice.id), {
                        fallback: "Could not delete the draft.",
                        after: () => navigate("/billing"),
                    })
                }
                loading={busy === "delete"}
                title="Delete this draft?"
                confirmLabel="Delete draft"
            >
                Its trips go back to Trips to invoice.
            </ConfirmDialog>

            {voidOpen && (
                <VoidInvoiceDialog
                    invoice={invoice}
                    saving={busy === "void"}
                    onClose={() => setVoidOpen(false)}
                    onVoid={async (reason) => {
                        const ok = await run("void", () => billingApi.voidInvoice(invoice.id, reason), { fallback: "Could not void the invoice." });
                        if (ok) setVoidOpen(false);
                    }}
                />
            )}
        </div>
    );
}

export default InvoiceDetailPage;
