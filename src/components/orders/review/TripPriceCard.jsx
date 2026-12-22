import { Checkbox } from "../../ui/Checkbox";
import { Card } from "../../ui/Card";
import { Input } from "../../ui/Input";
import { formatCurrency } from "../../../utils/orders";

function inputValue(value) {
    const number = Number(value);
    return Number.isFinite(number) ? String(Math.round(number * 100) / 100) : "";
}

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

function PriceInputRow({
    id,
    label,
    note,
    value,
    onChange,
    readOnly,
    formatValue = (current) => current,
}) {
    if (readOnly) {
        return <PriceRow label={label} note={note} value={formatValue(value)} />;
    }

    return (
        <div className="flex items-center justify-between gap-3 py-1.5">
            <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                <span className="block text-[15px] text-ink-soft">{label}</span>
                {note && (
                    <span className="block text-[13px] leading-4 text-ink-muted">{note}</span>
                )}
            </label>
            <div className="w-28 shrink-0">
                <Input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="h-9 w-full px-2.5 text-right text-[14px]"
                />
            </div>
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
    breakdown,
    onBreakdownChange,
}) {
    // Quote is the source of truth for the count so the "n × rate" note and
    // the manpower total can never disagree (e.g. 0 workers showing RM 80).
    const workerCount = quote.men ?? men ?? 0;
    const canEditBreakdown = !readOnly && typeof onBreakdownChange === "function";
    const breakdownValue = (key, fallback) =>
        breakdown?.[key] !== undefined ? breakdown[key] : inputValue(fallback);
    const updateBreakdown = (key) => (value) => onBreakdownChange?.(key, value);
    const priceValue =
        price === null || price === undefined ? inputValue(quote.total) : price;
    const displayTotal =
        price === null || price === undefined || String(price).trim() === ""
            ? quote.total
            : price;

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4">
                <h2 className="m-0 font-semibold text-ink">Trip price</h2>
                <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                    {readOnly
                        ? "Price confirmed for this trip."
                        : "Update the price for this trip."}
                </p>
            </div>

            <div className="px-4 pt-2 pb-1">
                <PriceInputRow
                    id="review-base-rate"
                    label="Base rate (RM)"
                    note={`${tripType}, ${weight || "load"}`}
                    value={breakdownValue("baseRate", quote.baseRate)}
                    onChange={updateBreakdown("baseRate")}
                    readOnly={!canEditBreakdown}
                    formatValue={formatCurrency}
                />
                <PriceInputRow
                    id="review-distance"
                    label="Distance (km)"
                    value={breakdownValue("distanceKm", quote.distanceKm)}
                    onChange={updateBreakdown("distanceKm")}
                    readOnly={!canEditBreakdown}
                    formatValue={(value) => `${value} km`}
                />
                <PriceInputRow
                    id="review-manpower"
                    label="Manpower (RM)"
                    note={`${workerCount} worker${workerCount === 1 ? "" : "s"} selected`}
                    value={breakdownValue("manpowerTotal", quote.manpowerTotal)}
                    onChange={updateBreakdown("manpowerTotal")}
                    readOnly={!canEditBreakdown}
                    formatValue={formatCurrency}
                />
                <PriceInputRow
                    id="review-toll-estimate"
                    label="Toll estimate (RM)"
                    value={breakdownValue("tollEstimate", quote.tollEstimate)}
                    onChange={updateBreakdown("tollEstimate")}
                    readOnly={!canEditBreakdown}
                    formatValue={formatCurrency}
                />
                <PriceInputRow
                    id="review-toll-surcharge"
                    label="Toll surcharge (RM)"
                    value={breakdownValue("tollSurcharge", quote.tollSurcharge)}
                    onChange={updateBreakdown("tollSurcharge")}
                    readOnly={!canEditBreakdown}
                    formatValue={formatCurrency}
                />
            </div>

            <div className="mx-4 border-t border-line-soft" />

            <div className="flex items-center justify-between gap-3 px-4 py-3">
                <label htmlFor="review-price" className="m-0 text-[17px] font-semibold text-ink">
                    Trip price
                </label>
                {readOnly ? (
                    <p className="m-0 text-[22px] leading-6 font-bold tracking-[-0.02em] text-primary">
                        {formatCurrency(displayTotal)}
                    </p>
                ) : (
                    <div className="relative w-36 shrink-0">
                        <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-[13px] font-semibold text-ink-muted">
                            RM
                        </span>
                        <Input
                            id="review-price"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            placeholder="0.00"
                            value={priceValue}
                            onChange={(event) => onPriceChange(event.target.value)}
                            className="h-10 pr-2.5 pl-9 text-right text-[18px] leading-7 font-bold tracking-[-0.02em] text-primary"
                        />
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2 border-t border-line-soft px-4 py-3">
                {!readOnly && (
                    <p className="m-0 text-[12px] leading-4 text-ink-muted">
                        Amounts follow the breakdown above. Edit any line, or type a trip
                        price here to override the total.
                    </p>
                )}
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
