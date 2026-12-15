import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    assignOrder,
    cancelOrder,
    completeOrder,
    confirmOrder,
    getOrder,
    listOrders,
    rejectOrder,
    toBookingBody,
    toStopPayload,
    updateOrder,
} from "../../api/bookingsApi";
import { AssignDriverDialog } from "../../components/orders/review/AssignDriverDialog";
import { BookingDetailsCard } from "../../components/orders/review/BookingDetailsCard";
import { CustomerContactCard } from "../../components/orders/review/CustomerContactCard";
import { JoinTripCard } from "../../components/orders/review/JoinTripCard";
import { OrderStatusCard } from "../../components/orders/review/OrderStatusCard";
import { TripPriceCard } from "../../components/orders/review/TripPriceCard";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { ORDER_STATUS_LABELS } from "../../data/ordersData";
import { usePermissions } from "../../hooks/usePermissions";
import { bumpRefreshKey } from "../../store/slices/ordersSlice";
import {
    formatDateTime,
    getJoinableTrips,
    getOrderContact,
    getOrderPickups,
    getOrderDestinations,
    getOrderQuote,
    getOrderTimeline,
    ORDER_STATUS_TONES,
    toDateTimeLocal,
} from "../../utils/orders";

// Fields the O4 edit (PUT /bookings/:id) persists. Price/trip type are NOT
// part of the edit body — they go through O5 confirm instead.
const EDIT_FIELDS = ["pickupAt", "from", "to", "weight", "goodsType", "men", "notes"];

function toFormState(order) {
    return {
        customer: order.customer ?? "",
        customerId: order.customerCode ?? order.customerId ?? "",
        pickupAt: toDateTimeLocal(order.pickupAt),
        from: order.from ?? "",
        to: order.to ?? "",
        pickupAddress: order.pickupAddress ?? "",
        destinationAddress: order.destinationAddress ?? "",
        // Read-only display of every booked stop (first stops stay editable
        // through from/to above); extra stops are resent unchanged on edit.
        pickupStops: getOrderPickups(order)
            .map((stop) => stop.label || stop.address || "")
            .filter(Boolean),
        destinationStops: getOrderDestinations(order)
            .map((stop) => stop.label || stop.address || "")
            .filter(Boolean),
        weight: order.weight ?? "",
        tripType: order.tripType || "1 way",
        goodsType: order.goodsType ?? "Pallet",
        men: String(order.men ?? 0),
        notes: order.notes ?? "",
        price: order.price != null ? String(order.price) : "",
    };
}

function parsePrice(value) {
    const number = Number.parseFloat(String(value).replace(/[^\d.]/g, ""));
    return Number.isFinite(number) ? number : undefined;
}

function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

// "Taiping, Perak" (the endpoints title) -> { city, state }; the address
// itself stays as booked — only city/state follow the edited text.
function parseCityState(text, fallback) {
    const parts = String(text ?? "")
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
    if (parts.length === 0) return fallback;
    return {
        city: parts[0],
        state: parts.length > 1 ? parts[parts.length - 1] : fallback.state,
    };
}

// Rebuild the O4 routes payload from the booked routes, applying the
// first-pickup / first-drop city-state edits from the review form.
function buildEditRoutes(order, form, initial) {
    const routes = (order.routes ?? []).map((route) => ({
        pickups: route.pickups.map(toStopPayload),
        dropoffs: route.dropoffs.map(toStopPayload),
    }));
    if (routes.length === 0) return routes;

    if (form.from !== initial.from && routes[0].pickups[0]) {
        const fallback = {
            city: routes[0].pickups[0].city,
            state: routes[0].pickups[0].state,
        };
        Object.assign(routes[0].pickups[0], parseCityState(form.from, fallback));
    }
    if (form.to !== initial.to && routes[0].dropoffs[0]) {
        const fallback = {
            city: routes[0].dropoffs[0].city,
            state: routes[0].dropoffs[0].state,
        };
        Object.assign(routes[0].dropoffs[0], parseCityState(form.to, fallback));
    }
    return routes;
}

const EDITABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED", "ASSIGNED", "ACCEPTED"];
const CONFIRMABLE_STATUSES = EDITABLE_STATUSES;
const ASSIGNABLE_STATUSES = ["CONFIRMED", "ASSIGNED", "ACCEPTED"];
const REJECTABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED"];
const CANCELLABLE_STATUSES = EDITABLE_STATUSES;

function OrderReviewContent({ order: initialOrder }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { can } = usePermissions();

    const [order, setOrder] = useState(initialOrder);
    const initial = useMemo(() => toFormState(order), [order]);
    const [form, setForm] = useState(initial);
    const [priceConfirmed, setPriceConfirmed] = useState(Boolean(order.priceConfirmed));
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(null);
    const [assignOpen, setAssignOpen] = useState(false);
    const [reasonDialog, setReasonDialog] = useState(null); // "reject" | "cancel"
    const [reason, setReason] = useState("");
    const [completeOpen, setCompleteOpen] = useState(false);
    const [joinableTrips, setJoinableTrips] = useState([]);

    const quote = useMemo(() => getOrderQuote(order), [order]);
    const contact = useMemo(() => getOrderContact(order), [order]);
    const timeline = useMemo(() => getOrderTimeline(order), [order]);
    const contactNotes = useMemo(
        () =>
            (order.timeline ?? []).map((event) => ({
                time: event.at,
                text: [event.statusLabel, event.note].filter(Boolean).join(" — "),
            })),
        [order],
    );

    // Join-trip suggestions come from other open bookings (O1 list).
    useEffect(() => {
        if (order.tripType !== "1 way") return undefined;
        let cancelled = false;
        listOrders({ status: "PENDING_REVIEW,CONFIRMED,ASSIGNED", limit: 50 })
            .then(({ items }) => {
                if (!cancelled) setJoinableTrips(getJoinableTrips(items, order));
            })
            .catch(() => {
                if (!cancelled) setJoinableTrips([]);
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [order.bookingId]);
    const effectiveJoinableTrips = order.tripType === "1 way" ? joinableTrips : [];

    const detailDirtyCount = EDIT_FIELDS.filter(
        (field) => form[field] !== initial[field],
    ).length;
    const dirtyCount =
        detailDirtyCount +
        (form.tripType !== initial.tripType ? 1 : 0) +
        (priceConfirmed !== Boolean(order.priceConfirmed) ? 1 : 0);

    const apiStatus = order.apiStatus;
    const canEdit = can("bookings.update") && EDITABLE_STATUSES.includes(apiStatus);
    const canConfirm = can("trips.convert") && CONFIRMABLE_STATUSES.includes(apiStatus);
    const canAssign = can("trips.assign") && ASSIGNABLE_STATUSES.includes(apiStatus);
    const canReject = can("bookings.update") && REJECTABLE_STATUSES.includes(apiStatus);
    const canCancel = can("bookings.update") && CANCELLABLE_STATUSES.includes(apiStatus);
    const canComplete = can("pods.verify") && apiStatus === "DELIVERED";

    const updateField = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const validate = () => {
        if (!form.from.trim() || !form.to.trim()) {
            setError("Pickup location and destination are required.");
            return false;
        }
        if (Number.isNaN(new Date(form.pickupAt).getTime())) {
            setError("Enter a valid pickup date and time.");
            return false;
        }
        return true;
    };

    const applyResult = (result, message) => {
        setOrder(result);
        setForm(toFormState(result));
        setPriceConfirmed(Boolean(result.priceConfirmed));
        setError("");
        dispatch(bumpRefreshKey());
        if (message) toast.success(message);
        return result;
    };

    // O4: PUT the edited routes/load/schedule/notes.
    const saveDraft = async () => {
        if (!validate()) return;
        const tonnage = Number.parseFloat(form.weight);
        if (!Number.isFinite(tonnage) || tonnage <= 0) {
            setError("Estimated tonnage must be more than 0.");
            return;
        }
        setBusy("edit");
        try {
            const result = await updateOrder(
                order.bookingId,
                toBookingBody({
                    loadingAt: new Date(form.pickupAt),
                    routes: buildEditRoutes(order, form, initial),
                    tonnage,
                    goodsType: form.goodsType,
                    manpower: Number(form.men) || 0,
                    notes: form.notes,
                }),
            );
            applyResult(result, "Draft saved. You can continue the review any time.");
        } catch (saveError) {
            setError(errorMessage(saveError, "Could not save the draft."));
        } finally {
            setBusy(null);
        }
    };

    // O5: confirm price + trip type (saving detail edits first when dirty).
    const confirmPrice = async () => {
        if (!validate()) return;
        const price = parsePrice(form.price);
        if (price === undefined || price < 0) {
            setError("Enter the trip price before confirming.");
            return;
        }
        setBusy("confirm");
        try {
            let current = order;
            if (canEdit && detailDirtyCount > 0) {
                const tonnage = Number.parseFloat(form.weight);
                if (!Number.isFinite(tonnage) || tonnage <= 0) {
                    setError("Estimated tonnage must be more than 0.");
                    return;
                }
                current = await updateOrder(
                    order.bookingId,
                    toBookingBody({
                        loadingAt: new Date(form.pickupAt),
                        routes: buildEditRoutes(order, form, initial),
                        tonnage,
                        goodsType: form.goodsType,
                        manpower: Number(form.men) || 0,
                        notes: form.notes,
                    }),
                );
            }
            const result = await confirmOrder(current.bookingId, {
                tripType: form.tripType,
                price,
                plannerNote: form.notes,
            });
            applyResult(result, `Price confirmed — ${order.id} is priced and ready to assign.`);
        } catch (confirmError) {
            setError(errorMessage(confirmError, "Could not confirm the price."));
        } finally {
            setBusy(null);
        }
    };

    // O6: assign driver & truck.
    const handleAssign = async ({ driverId, truckNo }) => {
        setBusy("assign");
        try {
            const result = await assignOrder(order.bookingId, { driverId, truckNo });
            setAssignOpen(false);
            applyResult(result, `Assigned to ${result.driver?.name ?? "driver"} · ${result.truckNo}.`);
        } catch (assignError) {
            setAssignOpen(false);
            setError(errorMessage(assignError, "Could not assign the driver."));
        } finally {
            setBusy(null);
        }
    };

    // O7 reject / O8 cancel — both need a reason (min 3 chars server-side).
    const submitReason = async () => {
        const trimmed = reason.trim();
        if (trimmed.length < 3) {
            setError("Give a reason (at least 3 characters) so the customer knows why.");
            return;
        }
        const kind = reasonDialog;
        setBusy(kind);
        try {
            const result =
                kind === "reject"
                    ? await rejectOrder(order.bookingId, trimmed)
                    : await cancelOrder(order.bookingId, trimmed);
            setReasonDialog(null);
            setReason("");
            applyResult(
                result,
                kind === "reject" ? "Order rejected." : "Order cancelled.",
            );
            if (kind === "reject") navigate("/orders");
        } catch (reasonError) {
            setError(errorMessage(reasonError, "Could not update the order."));
        } finally {
            setBusy(null);
        }
    };

    // O9: complete a delivered trip (POD checked).
    const submitComplete = async () => {
        setBusy("complete");
        try {
            const result = await completeOrder(order.bookingId);
            setCompleteOpen(false);
            applyResult(result, "Trip completed.");
        } catch (completeError) {
            setError(errorMessage(completeError, "Could not complete the trip."));
        } finally {
            setBusy(null);
        }
    };

    const newTrip = () => navigate("/orders?new=1");
    const reviewMatches = () => navigate(`/orders/${order.bookingId}/matches`);

    const submittedOn = order.createdAt
        ? formatDateTime(order.createdAt)
        : formatDateTime(order.pickupAt);
    const sourceLabel = order.source === "App" ? "customer app" : "planner desk";
    const actionBusy = busy !== null;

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
                                {ORDER_STATUS_LABELS[order.status] ?? order.statusLabel ?? order.status}
                            </StatusBadge>
                            {order.driver && (
                                <span className="text-[12px] font-semibold text-ink-muted">
                                    {order.driver.name}
                                    {order.truckNo ? ` · ${order.truckNo}` : ""}
                                </span>
                            )}
                        </div>
                        <p className="m-0 mt-1 text-[12.5px] leading-5 text-ink-muted">
                            Submitted from the {sourceLabel} on {submittedOn} by{" "}
                            {order.customer}
                            {order.rejectionReason && (
                                <>
                                    {" "}· Rejected: {order.rejectionReason}
                                </>
                            )}
                            {order.cancelReason && (
                                <>
                                    {" "}· Cancelled: {order.cancelReason}
                                </>
                            )}
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {canReject && (
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                    setReasonDialog("reject");
                                    setReason("");
                                    setError("");
                                }}
                                disabled={actionBusy}
                            >
                                Reject order
                            </Button>
                        )}
                        {canCancel && !canReject && (
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                    setReasonDialog("cancel");
                                    setReason("");
                                    setError("");
                                }}
                                disabled={actionBusy}
                            >
                                Cancel order
                            </Button>
                        )}
                        {canComplete && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setCompleteOpen(true)}
                                disabled={actionBusy}
                            >
                                Complete trip
                            </Button>
                        )}
                        {canEdit && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={saveDraft}
                                loading={busy === "edit"}
                                disabled={actionBusy}
                            >
                                Save draft
                            </Button>
                        )}
                        {canConfirm && (
                            <Button
                                size="sm"
                                onClick={confirmPrice}
                                loading={busy === "confirm"}
                                disabled={actionBusy}
                            >
                                Confirm price
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                            </Button>
                        )}
                        {canAssign && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setAssignOpen(true)}
                                disabled={actionBusy}
                            >
                                Assign driver
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {error && (
                <div className="mb-4">
                    <Alert type="error">{error}</Alert>
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <BookingDetailsCard
                        form={form}
                        onChange={updateField}
                        dirtyCount={dirtyCount}
                        customerReadOnly
                    />
                    <CustomerContactCard contact={contact} notes={contactNotes} />
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <TripPriceCard
                        quote={quote}
                        weight={order.weight}
                        tripType={form.tripType}
                        men={order.men}
                        price={form.price}
                        onPriceChange={(value) => updateField("price", value)}
                        priceConfirmed={priceConfirmed}
                        onToggleConfirmed={setPriceConfirmed}
                    />
                    <JoinTripCard
                        order={order}
                        matches={effectiveJoinableTrips}
                        onNewTrip={newTrip}
                        onReviewMatches={reviewMatches}
                    />
                    <OrderStatusCard steps={timeline} />
                </div>
            </div>

            <AssignDriverDialog
                open={assignOpen}
                order={order}
                loading={busy === "assign"}
                onClose={() => {
                    if (busy !== "assign") setAssignOpen(false);
                }}
                onAssign={handleAssign}
            />

            <ConfirmDialog
                open={reasonDialog !== null}
                onClose={() => {
                    if (!actionBusy) {
                        setReasonDialog(null);
                        setReason("");
                    }
                }}
                onConfirm={submitReason}
                title={reasonDialog === "reject" ? "Reject this order?" : "Cancel this order?"}
                description={
                    reasonDialog === "reject"
                        ? "The customer sees this reason. The booking leaves the planner queue (REJECTED)."
                        : "The booking is cancelled and the customer is notified."
                }
                confirmLabel={reasonDialog === "reject" ? "Reject order" : "Cancel order"}
                loading={actionBusy}
            >
                <div className="flex w-full flex-col gap-1.5">
                    <label
                        htmlFor="order-reason"
                        className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                    >
                        Reason
                    </label>
                    <textarea
                        id="order-reason"
                        rows={3}
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder={
                            reasonDialog === "reject"
                                ? "e.g. Pickup address could not be verified"
                                : "e.g. Customer postponed the shipment"
                        }
                        className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                    />
                </div>
            </ConfirmDialog>

            <ConfirmDialog
                open={completeOpen}
                onClose={() => {
                    if (!actionBusy) setCompleteOpen(false);
                }}
                onConfirm={submitComplete}
                title="Complete this trip?"
                description="POD has been checked. This closes the delivered trip (COMPLETED)."
                confirmLabel="Complete trip"
                tone="primary"
                loading={actionBusy}
            />
        </div>
    );
}

// Full-page planner review for a single order (O2: GET /bookings/:id).
export function OrderReviewPage() {
    const { orderId } = useParams();
    // Fetch result keyed by the requested id: `loading` is derived, so the
    // effect never sets state synchronously.
    const [fetched, setFetched] = useState(null);

    useEffect(() => {
        let cancelled = false;
        getOrder(orderId)
            .then((result) => {
                if (!cancelled) setFetched({ orderId, order: result, error: "" });
            })
            .catch((fetchError) => {
                if (!cancelled) {
                    setFetched({
                        orderId,
                        order: null,
                        error:
                            fetchError?.status === 404
                                ? "This order could not be found. It may have been removed."
                                : errorMessage(fetchError, "Could not load this order."),
                    });
                }
            });
        return () => {
            cancelled = true;
        };
    }, [orderId]);

    const loading = fetched?.orderId !== orderId;
    const order = fetched?.order ?? null;
    const loadError = fetched?.error ?? "";

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-3 py-20">
                <span
                    className="h-6 w-6 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
                    aria-hidden="true"
                />
                <p className="m-0 text-[13px] text-ink-muted">Loading order…</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">Order not found</h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError || "Go back to the orders list to pick another one."}
                </p>
                <Button to="/orders" className="mt-4">
                    Back to orders
                </Button>
            </div>
        );
    }

    return <OrderReviewContent key={order.bookingId} order={order} />;
}
