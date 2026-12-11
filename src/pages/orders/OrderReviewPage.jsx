import { ArrowLeft, ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookingDetailsCard } from "../../components/orders/review/BookingDetailsCard";
import { CustomerContactCard } from "../../components/orders/review/CustomerContactCard";
import { OrderStatusCard } from "../../components/orders/review/OrderStatusCard";
import { TripPriceCard } from "../../components/orders/review/TripPriceCard";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ORDER_STATUS_LABELS } from "../../data/ordersData";
import { selectOrderById, updateOrder, } from "../../store/slices/ordersSlice";
import {
    formatDateTime, getOrderContact, getOrderQuote, getOrderTimeline, ORDER_STATUS_TONES, toDateTimeLocal
} from "../../utils/orders";

const DIRTY_FIELDS = [
    "customer",
    "pickupAt",
    "from",
    "to",
    "weight",
    "tripType",
    "goodsType",
    "men",
    "notes",
    "price",
];

function toFormState(order) {
    return {
        customer: order.customer ?? "",
        customerId: order.customerId ?? "",
        pickupAt: toDateTimeLocal(order.pickupAt),
        from: order.from ?? "",
        to: order.to ?? "",
        pickupAddress: order.pickupAddress ?? `${order.from ?? ""}, Malaysia`,
        destinationAddress:
            order.destinationAddress ?? `${order.to ?? ""}, Malaysia`,
        weight: order.weight ?? "",
        tripType: order.tripType ?? "1 way",
        goodsType: order.goodsType ?? "Pallet",
        men: String(order.men ?? 1),
        notes: order.notes ?? "",
        price: String(getOrderQuote(order).total),
    };
}

function parsePrice(value) {
    const number = Number.parseFloat(String(value).replace(/[^\d.]/g, ""));
    return Number.isFinite(number) ? number : undefined;
}

function toChanges(form, priceConfirmed) {
    return {
        customer: form.customer.trim(),
        pickupAt: new Date(form.pickupAt).toISOString(),
        from: form.from.trim(),
        to: form.to.trim(),
        weight: form.weight.trim(),
        tripType: form.tripType,
        goodsType: form.goodsType,
        men: Number(form.men) || 1,
        notes: form.notes.trim(),
        price: parsePrice(form.price),
        priceConfirmed,
        updatedAt: new Date().toISOString(),
    };
}

function OrderReviewContent({ order }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const initial = useMemo(() => toFormState(order), [order]);
    const [form, setForm] = useState(initial);
    const [priceConfirmed, setPriceConfirmed] = useState(
        Boolean(order.priceConfirmed),
    );
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const quote = useMemo(() => getOrderQuote(order), [order]);
    const contact = useMemo(() => getOrderContact(order), [order]);
    const timeline = useMemo(() => getOrderTimeline(order), [order]);

    const dirtyCount =
        DIRTY_FIELDS.filter((field) => form[field] !== initial[field]).length +
        (priceConfirmed !== Boolean(order.priceConfirmed) ? 1 : 0);

    const updateField = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setNotice("");
    };

    const validate = () => {
        if (!form.customer.trim() || !form.from.trim() || !form.to.trim()) {
            setError("Customer, pickup location and destination are required.");
            return false;
        }
        if (Number.isNaN(new Date(form.pickupAt).getTime())) {
            setError("Enter a valid pickup date and time.");
            return false;
        }
        return true;
    };

    const saveDraft = () => {
        if (!validate()) return;
        const changes = toChanges(form, priceConfirmed);
        // Opening a review puts a brand-new order into the review queue.
        if (order.status === "new") changes.status = "under_review";
        dispatch(updateOrder({ id: order.id, changes }));
        setForm(toFormState({ ...order, ...changes }));
        setNotice("Draft saved. You can continue the review any time.");
    };

    const confirmAndAssign = () => {
        if (!validate()) return;
        dispatch(
            updateOrder({
                id: order.id,
                changes: {
                    ...toChanges(form, priceConfirmed),
                    status: "priced",
                },
            }),
        );
        navigate("/dispatch");
    };

    const rejectOrder = () => {
        dispatch(
            updateOrder({
                id: order.id,
                changes: {
                    status: "rejected",
                    updatedAt: new Date().toISOString(),
                },
            }),
        );
        navigate("/orders");
    };

    const submittedOn = order.createdAt
        ? formatDateTime(order.createdAt)
        : formatDateTime(order.pickupAt);
    const sourceLabel = order.source === "App" ? "customer app" : "planner desk";

    return (
        <div>
            <div className="mb-5">
                <Link
                    to="/orders"
                    className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted no-underline transition-colors hover:text-primary"
                >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                    Orders
                </Link>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="m-0 text-[22px] leading-7 font-bold tracking-[-0.02em] text-ink sm:text-[26px] sm:leading-8">
                                {order.id} · Planner review
                            </h1>
                            <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
                                {ORDER_STATUS_LABELS[order.status] ?? order.status}
                            </StatusBadge>
                        </div>
                        <p className="m-0 mt-1 text-[12.5px] leading-5 text-ink-muted">
                            Submitted from the {sourceLabel} on {submittedOn} by{" "}
                            {order.customer}
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button variant="danger" size="sm" onClick={rejectOrder}>
                            Reject order
                        </Button>
                        <Button variant="secondary" size="sm" onClick={saveDraft}>
                            Save draft
                        </Button>
                        <Button size="sm" onClick={confirmAndAssign}>
                            Confirm price &amp; assign
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </Button>
                    </div>
                </div>
            </div>

            {(error || notice) && (
                <div className="mb-4">
                    {error ? (
                        <Alert type="error">{error}</Alert>
                    ) : (
                        <Alert type="success">{notice}</Alert>
                    )}
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <BookingDetailsCard
                        form={form}
                        onChange={updateField}
                        dirtyCount={dirtyCount}
                    />
                    <CustomerContactCard
                        contact={contact}
                        notes={order.contactNotes ?? []}
                    />
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <TripPriceCard
                        quote={quote}
                        weight={order.weight}
                        tripType={order.tripType}
                        men={order.men}
                        price={form.price}
                        onPriceChange={(value) => updateField("price", value)}
                        priceConfirmed={priceConfirmed}
                        onToggleConfirmed={setPriceConfirmed}
                    />
                    <OrderStatusCard steps={timeline} />
                </div>
            </div>
        </div>
    );
}

// Full-page planner review for a single order. 
export function OrderReviewPage() {
    const { orderId } = useParams();
    const order = useSelector((state) => selectOrderById(state, orderId));

    if (!order) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">Order not found</h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    This order may have been removed. Go back to the orders list to pick
                    another one.
                </p>
                <Button to="/orders" className="mt-4">
                    Back to orders
                </Button>
            </div>
        );
    }

    return <OrderReviewContent key={order.id} order={order} />;
}
