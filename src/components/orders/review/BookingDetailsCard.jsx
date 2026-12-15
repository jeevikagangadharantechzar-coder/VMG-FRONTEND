import { Card } from "../../ui/Card";
import { Select } from "../../ui/Select";
import { TextField } from "../../ui/TextField";
import { ORDER_TRIP_TYPE_OPTIONS } from "../../../utils/orders";
import { cn } from "../../../utils/cn";

const GOODS_OPTIONS = [
    { value: "Pallet", label: "Pallet" },
    { value: "Bag", label: "Bag" },
    { value: "Loose", label: "Loose" },
];

const MANPOWER_OPTIONS = Array.from({ length: 21 }, (_, count) => ({
    value: String(count),
    label: `${count} worker${count === 1 ? "" : "s"}`,
}));

function SelectField({ id, label, value, onChange, options, disabled = false }) {
    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={id}
                className="text-[13px] leading-[18px] font-semibold text-ink-soft"
            >
                {label}
            </label>
            <Select
                id={id}
                label={label}
                value={value}
                onChange={onChange}
                options={options}
                disabled={disabled}
            />
        </div>
    );
}

export function BookingDetailsCard({ form, onChange, dirtyCount, customerReadOnly = false, readOnly = false }) {
    const hasEdits = dirtyCount > 0;

    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line-soft px-4 py-4 sm:px-5">
                <div>
                    <h2 className="m-0 font-semibold text-ink">
                        Booking details
                    </h2>
                    <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                        Verify every field with the customer before pricing.
                    </p>
                </div>
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                        hasEdits
                            ? "bg-primary-soft text-primary"
                            : "bg-surface-muted text-ink-muted",
                    )}
                >
                    {hasEdits
                        ? `Edited ${dirtyCount} field${dirtyCount > 1 ? "s" : ""}`
                        : "No changes"}
                </span>
            </div>

            <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
                <TextField
                    id="review-customer"
                    label="Customer"
                    value={form.customer}
                    onChange={(event) => onChange("customer", event.target.value)}
                    readOnly={customerReadOnly || readOnly}
                    hint={form.customerId ? `Customer ID · ${form.customerId}` : undefined}
                />

                <TextField
                    id="review-pickup-at"
                    label="Pickup date & time"
                    type="datetime-local"
                    value={form.pickupAt}
                    onChange={(event) => onChange("pickupAt", event.target.value)}
                    readOnly={readOnly}
                />

                <TextField
                    id="review-from"
                    label="Pickup location"
                    value={form.from}
                    onChange={(event) => onChange("from", event.target.value)}
                    readOnly={readOnly}
                    hint={form.pickupAddress}
                />

                <TextField
                    id="review-to"
                    label="Destination location"
                    value={form.to}
                    onChange={(event) => onChange("to", event.target.value)}
                    readOnly={readOnly}
                    hint={form.destinationAddress}
                />

                <TextField
                    id="review-weight"
                    label="Estimated tonnage"
                    placeholder="e.g. 12 t"
                    value={form.weight}
                    onChange={(event) => onChange("weight", event.target.value)}
                    readOnly={readOnly}
                />

                <SelectField
                    id="review-trip-type"
                    label="Trip type"
                    value={form.tripType}
                    onChange={(event) => onChange("tripType", event.target.value)}
                    options={ORDER_TRIP_TYPE_OPTIONS}
                    disabled={readOnly}
                />

                <SelectField
                    id="review-goods-type"
                    label="Goods type"
                    value={form.goodsType}
                    onChange={(event) => onChange("goodsType", event.target.value)}
                    options={GOODS_OPTIONS}
                    disabled={readOnly}
                />

                <SelectField
                    id="review-manpower"
                    label="Manpower"
                    value={form.men}
                    onChange={(event) => onChange("men", event.target.value)}
                    options={MANPOWER_OPTIONS}
                    disabled={readOnly}
                />

                {(form.pickupStops?.length > 1 || form.destinationStops?.length > 1) && (
                    <div className="flex flex-col gap-1 rounded-control bg-surface-muted px-3 py-2 text-[12px] leading-5 text-ink-soft sm:col-span-2">
                        {form.pickupStops?.length > 1 && (
                            <p className="m-0">
                                <span className="font-semibold text-ink">Pickups:</span>{" "}
                                {form.pickupStops.join(" · ")}
                            </p>
                        )}
                        {form.destinationStops?.length > 1 && (
                            <p className="m-0">
                                <span className="font-semibold text-ink">Drops:</span>{" "}
                                {form.destinationStops.join(" · ")}
                            </p>
                        )}
                        <p className="m-0 text-[11px] text-ink-muted">
                            Extra stops stay as booked. The first pickup and
                            drop above are the editable route shown in the
                            trips table.
                        </p>
                    </div>
                )}

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        htmlFor="review-notes"
                        className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                    >
                        Planner notes
                    </label>
                    <textarea
                        id="review-notes"
                        rows={2}
                        value={form.notes}
                        onChange={(event) => onChange("notes", event.target.value)}
                        readOnly={readOnly}
                        placeholder="Anything the customer or driver should know"
                        className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                    />
                </div>
            </div>
        </Card>
    );
}
