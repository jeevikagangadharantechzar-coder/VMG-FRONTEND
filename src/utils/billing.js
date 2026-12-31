// Billing: labels, tones and money/date formatting shared by the billing pages.

export const INVOICE_STATE = {
    DRAFT: { label: "Draft", tone: "neutral" },
    UNPAID: { label: "Unpaid", tone: "primary" },
    PARTLY_PAID: { label: "Partly paid", tone: "warning" },
    OVERDUE: { label: "Overdue", tone: "danger" },
    PAID: { label: "Paid", tone: "success" },
    VOID: { label: "Void", tone: "neutral" },
};

// Invoices & payments page tabs (the Billing page shows the drafts).
export const LEDGER_TABS = [
    { id: "unpaid", label: "Unpaid" },
    { id: "overdue", label: "Overdue" },
    { id: "paid", label: "Paid" },
    { id: "void", label: "Void" },
    { id: "all", label: "All invoices" },
    { id: "payments", label: "Payments received" },
];

export const PAYMENT_METHODS = [
    { value: "BANK_TRANSFER", label: "Bank transfer" },
    { value: "CHEQUE", label: "Cheque" },
    { value: "CASH", label: "Cash" },
    { value: "ONLINE", label: "Online payment" },
    { value: "OTHER", label: "Other" },
];

export const BILLING_CYCLE_LABELS = { SINGLE: "Pay per trip", WEEKLY: "Weekly", MONTHLY: "Monthly" };
export const INVOICE_FREQUENCY_LABELS = { SUMMARY: "One invoice for all trips", INDIVIDUAL: "One invoice per trip" };

const AMOUNT_FORMAT = new Intl.NumberFormat("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// 1234.5 -> "MYR 1,234.50"
export function formatMoney(value, currency = "MYR") {
    const number = Number(value);
    return Number.isFinite(number) ? `${currency} ${AMOUNT_FORMAT.format(number)}` : "—";
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
// "2026-12-29" (a date without time) -> "29 Dec 2026"
export function formatDay(ymd) {
    if (!ymd) return "—";
    const date = new Date(`${String(ymd).slice(0, 10)}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? "—" : DATE_FORMAT.format(date);
}

// Today as YYYY-MM-DD in the browser's time zone (payment date default / max).
export function todayYmd() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function billingErrorMessage(error, fallback) {
    return (
        error?.errors?.map((entry) => entry.message).filter(Boolean).join(" ") ||
        error?.message ||
        fallback
    );
}
