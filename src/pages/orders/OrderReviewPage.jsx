import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { bookingsApi, toBookingBody, toStopPayload } from "../../api/bookingsApi";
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
    formatCurrency,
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
        price: order.price != null ? String(order.price) : null,
    };
}

function parsePrice(value) {
    const number = Number.parseFloat(String(value).replace(/[^\d.]/g, ""));
    return Number.isFinite(number) ? number : undefined;
}

// Override price is optional: left blank, the quote's default total
// (the "Trip price" shown on the card) is used as the confirmed price.
function parsePriceOrDefault(value, fallback) {
    if (String(value ?? "").trim()) return parsePrice(value);
    const fallbackNumber = Number(fallback);
    return Number.isFinite(fallbackNumber) ? fallbackNumber : undefined;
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
    if (form.to !== initial.to) {
        // `to` is the route endpoint = last drop-off, not the first one.
        const lastRoute = routes[routes.length - 1];
        const lastDrop = lastRoute.dropoffs[lastRoute.dropoffs.length - 1];
        if (lastDrop) {
            const fallback = {
                city: lastDrop.city,
                state: lastDrop.state,
            };
            Object.assign(lastDrop, parseCityState(form.to, fallback));
        }
    }
    return routes;
}

// Planner-review edits (details + price) lock once a driver is assigned;
// cancel stays available until the driver starts. Assigning/reassigning a
// driver & truck is a Dispatch job, never done from this page — Trips only
// hands the priced trip over to Dispatch (see goToDispatch below).
const EDITABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED"];
const CONFIRMABLE_STATUSES = EDITABLE_STATUSES;
const DISPATCH_STATUSES = ["CONFIRMED", "ASSIGNED", "ACCEPTED"];
const REJECTABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED"];
const CANCELLABLE_STATUSES = ["PENDING_REVIEW", "CONFIRMED", "ASSIGNED", "ACCEPTED"];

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
    const [confirmPriceOpen, setConfirmPriceOpen] = useState(false);
    const [reasonDialog, setReasonDialog] = useState(null); // "reject" | "cancel"
    const [reason, setReason] = useState("");
    const [completeOpen, setCompleteOpen] = useState(false);
    const [joinableTrips, setJoinableTrips] = useState([]);

    const quote = useMemo(() => getOrderQuote(order), [order]);
    const contact = useMemo(() => getOrderContact(order), [order]);
    const timeline = useMemo(() => getOrderTimeline(order), [order]);

    // Join-trip suggestions come from other open bookings (O1 list).
    useEffect(() => {
        if (order.tripType !== "1 way") return undefined;
        let cancelled = false;
        bookingsApi.listOrders({ status: "PENDING_REVIEW,CONFIRMED,ASSIGNED", limit: 50 })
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
    const isReviewStage = EDITABLE_STATUSES.includes(apiStatus);
    const canEdit = can("bookings.update") && isReviewStage;
    // Once the price is confirmed the trip is no longer a draft — detail
    // edits are saved as part of "Update price", so hide "Save draft".
    const canSaveDraft = canEdit && apiStatus === "PENDING_REVIEW";
    const canConfirm = can("trips.convert") && CONFIRMABLE_STATUSES.includes(apiStatus);
    const canGoToDispatch = can("trips.assign") && DISPATCH_STATUSES.includes(apiStatus);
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
            const result = await bookingsApi.updateOrder(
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

    // The price can only be confirmed once the customer has agreed to it:
    // validate first, then ask for a final confirmation before calling O5.
    // Confirming moves the trip to Priced (CONFIRMED) and hands it to
    // Dispatch — the driver is assigned there, only after the customer says OK.
    const openConfirmPrice = () => {
        if (!validate()) return;
        const price = parsePriceOrDefault(form.price, quote.total);
        if (!Number.isFinite(price) || price < 0) {
            setError("Enter a valid trip price, or leave it empty to use the default total.");
            return;
        }
        if (canEdit && detailDirtyCount > 0) {
            const tonnage = Number.parseFloat(form.weight);
            if (!Number.isFinite(tonnage) || tonnage <= 0) {
                setError("Estimated tonnage must be more than 0.");
                return;
            }
        }
        if (!priceConfirmed) {
            setError(
                "Call the customer first, then tick 'Price confirmed with customer' once they agree to this price.",
            );
            return;
        }
        setError("");
        setConfirmPriceOpen(true);
    };

    // O5: confirm price + trip type (saving detail edits first when dirty).
    const confirmPrice = async () => {
        if (!validate()) return;
        const price = parsePriceOrDefault(form.price, quote.total);
        if (!Number.isFinite(price) || price < 0) {
            setError("Enter a valid trip price, or leave it empty to use the default total.");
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
                current = await bookingsApi.updateOrder(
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
            const result = await bookingsApi.confirmOrder(current.bookingId, {
                tripType: form.tripType,
                price,
                plannerNote: form.notes,
            });
            applyResult(
                result,
                apiStatus === "PENDING_REVIEW"
                    ? `Price confirmed — ${order.id} is priced. You can now assign a driver in Dispatch.`
                    : `Price updated for ${order.id}.`,
            );
        } catch (confirmError) {
            setError(errorMessage(confirmError, "Could not confirm the price."));
        } finally {
            setConfirmPriceOpen(false);
            setBusy(null);
        }
    };

    // Assignment (O6) lives in Dispatch — Trips only hands the priced trip
    // over. Dispatch reads ?bookingId= and opens that trip's drawer.
    const goToDispatch = () => navigate(`/dispatch?bookingId=${order.bookingId}`);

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
                    ? await bookingsApi.rejectOrder(order.bookingId, trimmed)
                    : await bookingsApi.cancelOrder(order.bookingId, trimmed);
            setReasonDialog(null);
            setReason("");
            applyResult(
                result,
                kind === "reject" ? "Trip rejected." : "Trip cancelled.",
            );
            if (kind === "reject") navigate("/orders");
        } catch (reasonError) {
            setError(errorMessage(reasonError, "Could not update the trip."));
        } finally {
            setBusy(null);
        }
    };

    // O9: complete a delivered trip (POD checked).
    const submitComplete = async () => {
        setBusy("complete");
        try {
            const result = await bookingsApi.completeOrder(order.bookingId);
            setCompleteOpen(false);
            applyResult(result, "Trip completed.");
        } catch (completeError) {
            setError(errorMessage(completeError, "Could not complete the trip."));
        } finally {
            setBusy(null);
        }
    };

    const newTrip = () => navigate("/orders/new");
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
                    Trips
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
                                Reject trip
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
                                Cancel trip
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
                        {canSaveDraft && (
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
                                onClick={openConfirmPrice}
                                loading={busy === "confirm"}
                                disabled={actionBusy}
                            >
                                {apiStatus === "CONFIRMED" ? "Update price" : "Confirm price"}
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                            </Button>
                        )}
                        {canGoToDispatch && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={goToDispatch}
                                disabled={actionBusy}
                            >
                                {order.driver ? "Reassign in Dispatch" : "Assign in Dispatch"}
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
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
                        readOnly={!isReviewStage}
                    />
                    <CustomerContactCard contact={contact} />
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
                        readOnly={!isReviewStage}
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

            <ConfirmDialog
                open={confirmPriceOpen}
                onClose={() => {
                    if (!actionBusy) setConfirmPriceOpen(false);
                }}
                onConfirm={confirmPrice}
                title={
                    apiStatus === "CONFIRMED"
                        ? "Update confirmed price?"
                        : "Confirm price with customer?"
                }
                description="Only confirm after the customer has agreed to this price."
                confirmLabel={
                    apiStatus === "CONFIRMED" ? "Update price" : "Yes, customer agreed"
                }
                cancelLabel="Not yet"
                tone="primary"
                loading={busy === "confirm"}
            >
                <p className="m-0">
                    Has <strong>{order.customer}</strong> agreed to{" "}
                    <strong>
                        {formatCurrency(parsePriceOrDefault(form.price, quote.total))}
                    </strong>{" "}
                    for this{" "}
                    {form.tripType} trip?
                </p>
                <p className="m-0 mt-2">
                    {apiStatus === "CONFIRMED" ? (
                        <>
                            Updating will change the price on this trip.
                        </>
                    ) : (
                        <>
                            Confirming will mark this trip as <strong>Priced</strong> and
                            send it to <strong>Dispatch</strong>, where a driver &amp;
                            truck are assigned. The driver will not be assigned yet —
                            that is the next step, on the Dispatch page.
                        </>
                    )}
                </p>
            </ConfirmDialog>

            <ConfirmDialog
                open={reasonDialog !== null}
                onClose={() => {
                    if (!actionBusy) {
                        setReasonDialog(null);
                        setReason("");
                    }
                }}
                onConfirm={submitReason}
                title={reasonDialog === "reject" ? "Reject this trip?" : "Cancel this trip?"}
                description={
                    reasonDialog === "reject"
                        ? "The customer sees this reason. The booking leaves the planner queue (REJECTED)."
                        : "The booking is cancelled and the customer is notified."
                }
                confirmLabel={reasonDialog === "reject" ? "Reject trip" : "Cancel trip"}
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
        bookingsApi.getOrder(orderId)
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
                                ? "This trip could not be found. It may have been removed."
                                : errorMessage(fetchError, "Could not load this trip."),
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
                <p className="m-0 text-[13px] text-ink-muted">Loading trip…</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
                <h1 className="m-0 text-[22px] font-bold text-ink">Trip not found</h1>
                <p className="m-0 mt-1.5 text-[13px] text-ink-muted">
                    {loadError || "Go back to the trips list to pick another one."}
                </p>
                <Button to="/orders" className="mt-4">
                    Back to trips
                </Button>
            </div>
        );
    }

    return <OrderReviewContent key={order.bookingId} order={order} />;
}
