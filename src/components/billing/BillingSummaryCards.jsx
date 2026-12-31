import { formatMoney } from "../../utils/billing";
import { Card } from "../ui/Card";

function SummaryCard({ label, amount, note, tone, currency }) {
    const tones = { danger: "text-danger", success: "text-success", primary: "text-primary", ink: "text-ink" };
    return (
        <Card className="p-4">
            <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</p>
            <p className={`m-0 mt-1.5 text-[20px] leading-7 font-bold tracking-[-0.01em] ${tones[tone] ?? tones.ink}`}>
                {formatMoney(amount, currency)}
            </p>
            <p className="m-0 mt-0.5 text-[12px] text-ink-muted">{note}</p>
        </Card>
    );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Outstanding / overdue / collected this month / waiting to be invoiced (GET /billing/summary). */
export function BillingSummaryCards({ summary }) {
    if (!summary) return null;
    const currency = summary.currency;
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
                label="To invoice"
                amount={summary.unbilled.amount}
                note={`${plural(summary.unbilled.trips, "completed trip")} not invoiced`}
                tone="primary"
                currency={currency}
            />
            <SummaryCard
                label="Outstanding"
                amount={summary.outstanding.amount}
                note={`${plural(summary.outstanding.invoices, "unpaid invoice")}`}
                currency={currency}
            />
            <SummaryCard
                label="Overdue"
                amount={summary.overdue.amount}
                note={`${plural(summary.overdue.invoices, "invoice")} past due`}
                tone={summary.overdue.invoices ? "danger" : "ink"}
                currency={currency}
            />
            <SummaryCard
                label="Collected this month"
                amount={summary.collectedThisMonth.amount}
                note={plural(summary.collectedThisMonth.payments, "payment")}
                tone="success"
                currency={currency}
            />
        </div>
    );
}
