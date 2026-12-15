import { Card } from "../../ui/Card";
import { formatCurrency, formatPickup, getOrderQuote } from "../../../utils/orders";

function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <p className="m-0 text-[13px] tracking-[0.04em] text-ink-muted">
                {label}
            </p>
            <p className="m-0 mt-1 text-[15px] font-medium leading-[18px] text-ink">{children}</p>
        </div>
    );
}

//  The booking as it will be created for the second leg
export function NewBookingCard({ order }) {
    const quote = getOrderQuote(order);
    const workers = Number(order.men) || 1;

    return (
        <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3.5">
                <h2 className="m-0 leading-5 font-semibold text-ink">
                    New booking (becomes leg 2)
                </h2>
                {/* <span
                    className="grid h-6 w-6 place-items-center rounded-md text-ink-muted"
                    aria-hidden="true"
                >
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </span> */}
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3.5 sm:grid-cols-3 xl:grid-cols-6">
                <Field label="Customer">{order.customer}</Field>
                <Field label="Pickup">{order.pickupAddress ?? order.from}</Field>
                <Field label="Destination">
                    {order.destinationAddress ?? order.to}
                </Field>
                <Field label="Loading">{formatPickup(order.pickupAt)}</Field>
                <Field label="Load">
                    {order.weight} · {order.goodsType} · {workers}{" "}
                    {workers === 1 ? "worker" : "workers"}
                </Field>
                <Field label="Price">{formatCurrency(quote.total)}</Field>
            </div>
        </Card>
    );
}
