import { BILLING_CYCLE_LABELS, INVOICE_FREQUENCY_LABELS, formatMoney } from "../../utils/billing";
import { formatDateTime } from "../../utils/orders";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";

/** One customer's completed trips that are not invoiced yet; tick trips and create a draft invoice. */
export function UnbilledCustomerCard({ group, selected, onToggle, onToggleAll, onCreate, creating, canCreate }) {
    const { customer, trips, currency } = group;
    const chosen = trips.filter((trip) => selected.has(trip.id));
    const chosenTotal = chosen.reduce((sum, trip) => sum + trip.price, 0);
    const allChosen = chosen.length === trips.length;

    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-4 py-3">
                <div className="min-w-0">
                    <h3 className="m-0 text-[15px] leading-5 font-bold text-ink">
                        {customer.displayName}
                        {customer.customerCode && (
                            <span className="ml-2 text-[12px] font-semibold text-ink-muted">{customer.customerCode}</span>
                        )}
                    </h3>
                    <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                        {BILLING_CYCLE_LABELS[customer.billingCycle] ?? customer.billingCycle} ·{" "}
                        {INVOICE_FREQUENCY_LABELS[customer.invoiceFrequency] ?? "One invoice for all trips"} ·{" "}
                        {customer.creditTermsDays ? `${customer.creditTermsDays} days credit` : "Due on issue"}
                    </p>
                </div>
                <div className="text-right">
                    <p className="m-0 text-[15px] font-bold text-ink">{formatMoney(group.total, currency)}</p>
                    <p className="m-0 text-[12px] text-ink-muted">
                        {group.tripCount === 1 ? "1 trip" : `${group.tripCount} trips`}
                    </p>
                </div>
            </div>

            <ul className="m-0 list-none p-0">
                {canCreate && trips.length > 1 && (
                    <li className="border-b border-line-soft bg-surface-subtle px-4 py-2">
                        <Checkbox
                            id={`all-${customer.id}`}
                            size="sm"
                            label={allChosen ? "Unselect all" : "Select all"}
                            checked={allChosen}
                            onChange={() => onToggleAll(group, !allChosen)}
                        />
                    </li>
                )}
                {trips.map((trip) => (
                    <li key={trip.id} className="flex items-center gap-3 border-b border-line-soft px-4 py-2.5 last:border-0">
                        {canCreate && (
                            <Checkbox
                                id={`trip-${trip.id}`}
                                size="sm"
                                ariaLabel={`Select ${trip.bookingCode}`}
                                checked={selected.has(trip.id)}
                                onChange={() => onToggle(trip.id)}
                            />
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="m-0 text-[12.5px] leading-4 font-semibold text-ink">{trip.description}</p>
                            <p className="m-0 mt-0.5 text-[11.5px] leading-4 text-ink-muted">
                                Completed {formatDateTime(trip.completedAt)}
                                {trip.truckNo ? ` · ${trip.truckNo}` : ""}
                            </p>
                        </div>
                        <p className="m-0 text-[12.5px] font-semibold whitespace-nowrap text-ink">
                            {formatMoney(trip.price, trip.currency)}
                        </p>
                    </li>
                ))}
            </ul>

            {canCreate && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                    <p className="m-0 text-[12px] text-ink-muted">
                        {chosen.length
                            ? `${chosen.length} selected · ${formatMoney(chosenTotal, currency)} before tax`
                            : "Tick the trips to put on one invoice."}
                    </p>
                    <Button size="sm" onClick={() => onCreate(group, chosen)} disabled={!chosen.length || creating} loading={creating}>
                        Create draft invoice
                    </Button>
                </div>
            )}
        </Card>
    );
}
