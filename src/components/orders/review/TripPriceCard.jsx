import { Checkbox } from "../../ui/Checkbox";
import { Card } from "../../ui/Card";
import { TextField } from "../../ui/TextField";
import { formatCurrency } from "../../../utils/orders";

function PriceRow({ label, note, value }) {
    return (
        <div className="flex items-start justify-between gap-3 py-1.5">
            <div className="min-w-0">
                <p className="m-0 text-[15px] text-ink-soft">{label}</p>
                {note && <p className="m-0 text-[15px] text-ink-muted">{note}</p>}
            </div>
            <span className="shrink-0 text-[15px] font-medium text-ink">{value}</span>
        </div>
    );
}

/** Quote breakdown and price override for the planner review. */
export function TripPriceCard({
    quote,
    weight,
    tripType,
    men,
    price,
    onPriceChange,
    priceConfirmed,
    onToggleConfirmed,
    readOnly = false,
}) {
    // Quote is the source of truth for the count so the "n × rate" note and
    // the manpower total can never disagree (e.g. 0 workers showing RM 80).
    const workerCount = quote.men ?? men ?? 0;

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4">
                <h2 className="m-0 font-semibold text-ink">Trip price</h2>
                <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                    {readOnly ? "Price confirmed for this trip." : "Update the price for this trip."}
                </p>
            </div>

            <div className="px-4 pt-2 pb-1">
                <PriceRow
                    label="Base rate"
                    note={`${tripType}, ${weight || "load"}`}
                    value={formatCurrency(quote.baseRate)}
                />
                <PriceRow label="Distance" value={`${quote.distanceKm} km`} />
                <PriceRow
                    label="Manpower"
                    note={`${workerCount} × ${formatCurrency(quote.manpowerRate)}`}
                    value={formatCurrency(quote.manpowerTotal)}
                />
                <PriceRow label="Toll estimate" value={formatCurrency(quote.tollEstimate)} />
                <PriceRow
                    label="Toll surcharge"
                    value={formatCurrency(quote.tollSurcharge)}
                />
            </div>

            <div className="mx-4 border-t border-line-soft" />

            <div className="flex items-baseline justify-between gap-3 px-4 py-3">
                <p className="m-0 text-[17px] font-semibold text-ink">Trip price</p>
                <p className="m-0 text-[22px] leading-6 font-bold tracking-[-0.02em] text-primary">
                    {formatCurrency(quote.total)}
                </p>
            </div>

            <div className="flex flex-col gap-2 border-t border-line-soft px-4 py-3">
                <TextField
                    id="review-price"
                    label="Override price (RM)"
                    inputMode="decimal"
                    placeholder="Leave empty for default total"
                    hint={`Optional — leave empty to use the default total of ${formatCurrency(quote.total)}.`}
                    value={price}
                    onChange={(event) => onPriceChange(event.target.value)}
                    readOnly={readOnly}
                />
                <p className="m-0 text-[13px] leading-4 text-ink-muted">
                    Billed monthly · 60 days credit, per customer profile.
                </p>
                <Checkbox
                    id="review-price-confirmed"
                    label="Price confirmed with customer"
                    checked={priceConfirmed}
                    onChange={(event) => onToggleConfirmed(event.target.checked)}
                    disabled={readOnly}
                />
            </div>
        </Card>
    );
}
