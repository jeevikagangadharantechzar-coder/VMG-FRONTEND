import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { billingApi } from "../../api/billingApi";
import { formatMoney } from "../../utils/billing";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";
import { Input } from "../ui/Input";
import { TextField } from "../ui/TextField";

const toForm = (invoice) => ({
    bookingIds: invoice.items.filter((item) => item.bookingId).map((item) => item.bookingId),
    extras: invoice.items
        .filter((item) => item.isExtra)
        .map((item) => ({ key: `x${item.id}`, description: item.description, amount: String(item.amount) })),
    notes: invoice.notes ?? "",
    creditTermsDays: String(invoice.creditTermsDays ?? 0),
});

let extraKey = 0;

/** Edit a draft: which trips are on it, extra charges (tolls, discounts), notes and credit terms. */
export function DraftInvoiceEditor({ invoice, saving, onSave }) {
    const [form, setForm] = useState(() => toForm(invoice));
    const [error, setError] = useState("");
    // The customer's other trips that are not invoiced yet (to add to this draft).
    const [freeTrips, setFreeTrips] = useState([]);

    useEffect(() => {
        let cancelled = false;
        billingApi
            .unbilled({ customerId: invoice.customer.id })
            .then((result) => {
                if (!cancelled) setFreeTrips(result.customers[0]?.trips ?? []);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [invoice.customer.id, invoice.items]);

    const tripLines = invoice.items.filter((item) => item.bookingId);
    const set = (patch) => {
        setForm((current) => ({ ...current, ...patch }));
        setError("");
    };
    const toggleTrip = (id) =>
        set({ bookingIds: form.bookingIds.includes(id) ? form.bookingIds.filter((x) => x !== id) : [...form.bookingIds, id] });
    const setExtra = (key, patch) => set({ extras: form.extras.map((x) => (x.key === key ? { ...x, ...patch } : x)) });

    const submit = () => {
        const extras = form.extras.filter((x) => x.description.trim() || x.amount.trim());
        for (const x of extras) {
            if (x.description.trim().length < 2) return setError("Describe each extra charge.");
            if (!/^-?\d+(\.\d{1,2})?$/.test(x.amount.trim()) || Number(x.amount) === 0) {
                return setError("Each extra charge needs an amount with at most 2 decimals (negative for a discount).");
            }
        }
        const terms = Number(form.creditTermsDays);
        if (!Number.isInteger(terms) || terms < 0 || terms > 365) return setError("Credit terms must be 0 to 365 days.");
        if (!form.bookingIds.length && !extras.length) return setError("An invoice needs at least 1 trip or charge.");
        onSave({
            bookingIds: form.bookingIds,
            extraItems: extras.map((x) => ({ description: x.description.trim(), amount: Number(x.amount) })),
            notes: form.notes.trim(),
            creditTermsDays: terms,
        });
    };

    return (
        <Card className="p-4 sm:p-5">
            <h2 className="m-0 text-[15px] font-bold text-ink">Edit draft</h2>
            <p className="m-0 mt-0.5 text-[12px] text-ink-muted">Changes show on the invoice after you save.</p>

            <p className="m-0 mt-4 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Trips</p>
            <ul className="m-0 mt-1.5 flex list-none flex-col gap-1.5 p-0">
                {[...tripLines.map((item) => ({ id: item.bookingId, label: item.description, amount: item.amount })),
                    ...freeTrips.map((trip) => ({ id: trip.id, label: trip.description, amount: trip.price, isNew: true }))].map((trip) => (
                    <li key={trip.id} className="flex items-center gap-2.5">
                        <Checkbox
                            id={`draft-trip-${trip.id}`}
                            size="sm"
                            ariaLabel={`Keep ${trip.label}`}
                            checked={form.bookingIds.includes(trip.id)}
                            onChange={() => toggleTrip(trip.id)}
                        />
                        <span className="min-w-0 flex-1 text-[12.5px] text-ink">
                            {trip.label}
                            {trip.isNew && <span className="ml-1.5 text-[11px] font-semibold text-primary">not invoiced</span>}
                        </span>
                        <span className="text-[12.5px] whitespace-nowrap text-ink-soft">{formatMoney(trip.amount, invoice.currency)}</span>
                    </li>
                ))}
            </ul>

            <p className="m-0 mt-4 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Extra charges</p>
            <div className="mt-1.5 flex flex-col gap-2">
                {form.extras.map((x) => (
                    <div key={x.key} className="flex items-center gap-2">
                        <Input
                            value={x.description}
                            onChange={(event) => setExtra(x.key, { description: event.target.value })}
                            placeholder="Toll charges"
                            aria-label="Charge description"
                            maxLength={500}
                            className="h-9 text-[13px]"
                        />
                        <Input
                            value={x.amount}
                            onChange={(event) => setExtra(x.key, { amount: event.target.value })}
                            placeholder="0.00"
                            inputMode="decimal"
                            aria-label="Charge amount"
                            className="h-9 w-[110px] shrink-0 text-right text-[13px]"
                        />
                        <button
                            type="button"
                            onClick={() => set({ extras: form.extras.filter((y) => y.key !== x.key) })}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control text-ink-muted hover:bg-danger-soft hover:text-danger"
                            aria-label="Remove charge"
                        >
                            <Trash2 className="h-4 w-4" strokeWidth={2} />
                        </button>
                    </div>
                ))}
                <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => set({ extras: [...form.extras, { key: `n${++extraKey}`, description: "", amount: "" }] })}
                >
                    <Plus className="h-4 w-4" strokeWidth={2} />
                    Add charge or discount
                </Button>
                <p className="m-0 text-[11.5px] text-ink-muted">Use a negative amount for a discount.</p>
            </div>

            <div className="mt-4 grid gap-3">
                <TextField
                    id="draft-credit-terms"
                    label="Credit terms (days)"
                    type="number"
                    min="0"
                    max="365"
                    value={form.creditTermsDays}
                    onChange={(event) => set({ creditTermsDays: event.target.value })}
                    hint="Due date = issue date + these days."
                />
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="draft-notes" className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                        Notes on the invoice
                    </label>
                    <textarea
                        id="draft-notes"
                        value={form.notes}
                        onChange={(event) => set({ notes: event.target.value })}
                        rows={3}
                        maxLength={1000}
                        placeholder="Thank you for your business"
                        className="w-full resize-none rounded-control border border-line bg-surface px-3 py-2.5 text-[14px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                    />
                </div>
            </div>

            {error && <p className="m-0 mt-3 text-[12px] text-danger">{error}</p>}

            <div className="mt-4 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => { setForm(toForm(invoice)); setError(""); }} disabled={saving}>
                    Reset
                </Button>
                <Button size="sm" onClick={submit} loading={saving}>
                    Save draft
                </Button>
            </div>
        </Card>
    );
}
