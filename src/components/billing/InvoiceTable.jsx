import { INVOICE_STATE, formatDay, formatMoney } from "../../utils/billing";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";

const COLUMNS = [
    {
        key: "invoice",
        header: "Invoice",
        render: (inv) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-bold whitespace-nowrap text-ink">
                    {inv.invoiceNo ?? "Draft"}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap text-ink-muted">
                    {inv.tripCount === 1 ? "1 trip" : `${inv.tripCount} trips`}
                </p>
            </div>
        ),
    },
    {
        key: "customer",
        header: "Customer",
        render: (inv) => (
            <div>
                <p className="m-0 max-w-[200px] text-[12.5px] leading-4 font-semibold text-ink">
                    {inv.customer?.displayName ?? "—"}
                </p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 text-ink-muted">{inv.customer?.customerCode}</p>
            </div>
        ),
    },
    {
        key: "dates",
        header: "Issued · Due",
        render: (inv) =>
            inv.issueDate ? (
                <div>
                    <p className="m-0 text-[12.5px] leading-4 whitespace-nowrap text-ink">{formatDay(inv.issueDate)}</p>
                    <p
                        className={`m-0 mt-0.5 text-[11.5px] leading-4 whitespace-nowrap ${
                            inv.state === "OVERDUE" ? "font-semibold text-danger" : "text-ink-muted"
                        }`}
                    >
                        Due {formatDay(inv.dueDate)}
                        {inv.daysOverdue > 0 ? ` · ${inv.daysOverdue} d late` : ""}
                    </p>
                </div>
            ) : (
                <p className="m-0 text-[12px] text-ink-muted">Not issued</p>
            ),
    },
    {
        key: "total",
        header: "Total",
        className: "text-right",
        headerClassName: "text-right",
        render: (inv) => (
            <p className="m-0 text-[12.5px] font-semibold whitespace-nowrap text-ink">{formatMoney(inv.total, inv.currency)}</p>
        ),
    },
    {
        key: "balance",
        header: "Balance",
        className: "text-right",
        headerClassName: "text-right",
        render: (inv) => (
            <p className={`m-0 text-[12.5px] font-semibold whitespace-nowrap ${inv.balance > 0 ? "text-ink" : "text-ink-muted"}`}>
                {inv.status === "DRAFT" || inv.status === "VOID" ? "—" : formatMoney(inv.balance, inv.currency)}
            </p>
        ),
    },
    {
        key: "status",
        header: "Status",
        render: (inv) => {
            const meta = INVOICE_STATE[inv.state] ?? INVOICE_STATE.UNPAID;
            return <Pill tone={meta.tone}>{inv.stateLabel ?? meta.label}</Pill>;
        },
    },
];

/** Invoices with their status and balance; a row opens the invoice. */
export function InvoiceTable({ invoices, onOpen, emptyTitle = "No invoices here", emptyDescription }) {
    return (
        <DataTable
            columns={COLUMNS}
            rows={invoices}
            rowKey={(inv) => inv.id}
            onRowClick={onOpen}
            minWidth={900}
            cellClassName="px-4 py-3 align-middle text-[13px]"
            emptyTitle={emptyTitle}
            emptyDescription={emptyDescription}
        />
    );
}
