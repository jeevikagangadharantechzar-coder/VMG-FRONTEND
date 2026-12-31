import { PAYMENT_METHODS, formatDay, formatMoney } from "../../utils/billing";
import { DataTable } from "../ui/DataTable";

const METHOD_LABELS = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]));

const COLUMNS = [
    { key: "paidAt", header: "Paid on", render: (p) => <span className="whitespace-nowrap text-ink">{formatDay(p.paidAt)}</span> },
    {
        key: "invoice",
        header: "Invoice",
        render: (p) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 font-bold whitespace-nowrap text-ink">{p.invoice?.invoiceNo}</p>
                <p className="m-0 mt-0.5 max-w-[220px] text-[11.5px] leading-4 text-ink-muted">{p.invoice?.customer?.displayName}</p>
            </div>
        ),
    },
    {
        key: "method",
        header: "Method",
        render: (p) => (
            <div>
                <p className="m-0 text-[12.5px] leading-4 text-ink">{METHOD_LABELS[p.method] ?? p.method}</p>
                <p className="m-0 mt-0.5 text-[11.5px] leading-4 text-ink-muted">{p.reference ?? "—"}</p>
            </div>
        ),
    },
    { key: "by", header: "Recorded by", render: (p) => <span className="text-ink-soft">{p.recordedBy?.name ?? "—"}</span> },
    {
        key: "amount",
        header: "Amount",
        className: "text-right",
        headerClassName: "text-right",
        render: (p) => <span className="font-semibold whitespace-nowrap text-ink">{formatMoney(p.amount)}</span>,
    },
];

/** Payments received; a row opens its invoice. */
export function PaymentsTable({ payments, onOpen }) {
    return (
        <DataTable
            columns={COLUMNS}
            rows={payments}
            rowKey={(p) => p.id}
            onRowClick={onOpen}
            minWidth={760}
            cellClassName="px-4 py-3 align-middle text-[13px]"
            emptyTitle="No payments here"
            emptyDescription="Payments recorded on invoices appear here."
        />
    );
}
