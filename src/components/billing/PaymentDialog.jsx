import { useState } from "react";
import { PAYMENT_METHODS, formatMoney, todayYmd } from "../../utils/billing";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { TextField } from "../ui/TextField";
import { SelectField } from "../settings/shared/SelectField";

/** Record money received for an invoice, or edit a recorded payment (`payment` given). */
export function PaymentDialog({ invoice, payment, saving, onClose, onSave }) {
    // Editing: the payment's own amount can go up to the balance plus itself.
    const max = Math.round((invoice.balance + (payment?.amount ?? 0)) * 100) / 100;
    const [form, setForm] = useState(() => ({
        amount: String(payment?.amount ?? invoice.balance),
        method: payment?.method ?? "BANK_TRANSFER",
        reference: payment?.reference ?? "",
        paidAt: payment?.paidAt ?? todayYmd(),
        note: payment?.note ?? "",
    }));
    const [error, setError] = useState("");
    const set = (patch) => {
        setForm((current) => ({ ...current, ...patch }));
        setError("");
    };

    const submit = () => {
        const text = form.amount.trim().replace(/,/g, "");
        if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) <= 0) return setError("Enter an amount more than 0, with at most 2 decimals.");
        if (Number(text) > max + 0.001) return setError(`At most ${formatMoney(max, invoice.currency)} (the balance).`);
        if (!form.paidAt || form.paidAt > todayYmd()) return setError("The payment date cannot be in the future.");
        onSave({
            amount: Number(text),
            method: form.method,
            reference: form.reference.trim(),
            paidAt: form.paidAt,
            note: form.note.trim(),
        });
    };

    return (
        <Modal
            open
            onClose={saving ? () => {} : onClose}
            title={payment ? "Edit payment" : "Record payment"}
            description={`${invoice.invoiceNo} · balance ${formatMoney(invoice.balance, invoice.currency)}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button onClick={submit} loading={saving}>
                        {payment ? "Save payment" : "Record payment"}
                    </Button>
                </>
            }
        >
            <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                    id="payment-amount"
                    label={`Amount (${invoice.currency})`}
                    inputMode="decimal"
                    value={form.amount}
                    onChange={(event) => set({ amount: event.target.value })}
                />
                <TextField
                    id="payment-date"
                    label="Paid on"
                    type="date"
                    max={todayYmd()}
                    value={form.paidAt}
                    onChange={(event) => set({ paidAt: event.target.value })}
                />
                <SelectField
                    id="payment-method"
                    label="Method"
                    value={form.method}
                    onChange={(event) => set({ method: event.target.value })}
                    options={PAYMENT_METHODS}
                />
                <TextField
                    id="payment-reference"
                    label="Reference"
                    placeholder="Bank ref / cheque no"
                    maxLength={100}
                    value={form.reference}
                    onChange={(event) => set({ reference: event.target.value })}
                />
                <div className="sm:col-span-2">
                    <TextField
                        id="payment-note"
                        label="Note (optional)"
                        maxLength={500}
                        value={form.note}
                        onChange={(event) => set({ note: event.target.value })}
                    />
                </div>
            </div>
            {error && <p className="m-0 mt-3 text-[12px] text-danger">{error}</p>}
        </Modal>
    );
}
