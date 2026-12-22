import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { bookingsApi, toBookingBody, TRIP_TYPE_TO_CODE } from "../../api/bookingsApi";
import { customersApi } from "../../api/customersApi";
import { CustomerContactCard } from "../../components/orders/review/CustomerContactCard";
import { TripPriceCard } from "../../components/orders/review/TripPriceCard";
import { LocationPicker } from "../../components/orders/LocationPicker";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { SearchableSelect } from "../../components/ui/SearchableSelect";
import { Select } from "../../components/ui/Select";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { TextField } from "../../components/ui/TextField";
import {
    ORDER_STATUS_TONES,
    ORDER_TRIP_TYPE_OPTIONS,
    applyQuoteOverrides,
    formatCurrency,
    getOrderQuote,
} from "../../utils/orders";
import { usePermissions } from "../../hooks/usePermissions";
import { bumpRefreshKey } from "../../store/slices/ordersSlice";

const GOODS_OPTIONS = [
    { value: "Pallet", label: "Pallet" },
    { value: "Bag", label: "Bag" },
    { value: "Loose", label: "Loose" },
];

const MANPOWER_OPTIONS = Array.from({ length: 21 }, (_, count) => ({
    value: String(count),
    label: `${count} worker${count === 1 ? "" : "s"}`,
}));

// Local current time as YYYY-MM-DDTHH:MM for <input type="datetime-local">.
function nowDateTimeLocal() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

// A pin can be adjusted before reverse geocoding finishes, so fall back to
// the raw coordinates rather than sending an empty address to the API.
// city/state/postalCode come from the Photon result and are required by
// the bookings API (address + city + state per stop).
function normalizeStop(stop) {
    const coords = `${stop.lat.toFixed(5)}, ${stop.lng.toFixed(5)}`;
    return {
        locationName: stop.name || stop.label || "",
        address: stop.address || coords,
        city: stop.city ?? "",
        state: stop.state ?? "",
        postalCode: stop.postalCode ?? "",
        latitude: stop.lat,
        longitude: stop.lng,
    };
}

// Stop rows keep a stable id so removing a middle row does not shift the
// search text held inside each LocationPicker.
let nextStopId = 0;

function createStopEntry() {
    nextStopId += 1;
    return { id: nextStopId, value: null };
}

// The trip form survives the detour to "Add customer": the draft is stashed
// in sessionStorage before navigating away and restored (once) when the
// page comes back preselected with the newly created customer, so pickup /
// destination / date entries typed before the search are not lost.
const TRIP_DRAFT_KEY = "vmg:new-trip-draft";

function loadTripDraft() {
    try {
        const raw = sessionStorage.getItem(TRIP_DRAFT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed?.pickups) && Array.isArray(parsed?.destinations)
            ? parsed
            : null;
    } catch {
        return null;
    }
}

function clearTripDraft() {
    try {
        sessionStorage.removeItem(TRIP_DRAFT_KEY);
    } catch {
        // Storage unavailable (private mode etc.) — the draft is best-effort.
    }
}

// Restored stops get fresh ids so they cannot collide with the id counter
// after a full page reload reset it.
function restoreStops(stops) {
    return stops.map((stop) => ({ ...createStopEntry(), value: stop?.value ?? null }));
}

function createDefaults(customerId = "") {
    return {
        customerId,
        pickupAt: nowDateTimeLocal(),
        pickups: [createStopEntry()],
        destinations: [createStopEntry()],
        weight: "",
        goodsType: "Pallet",
        tripType: "1 way",
        price: null,
        priceBreakdown: {},
        men: "0",
        notes: "",
    };
}

function parsePriceOrDefault(value, fallback) {
    const text = String(value ?? "").trim();
    if (!text) {
        const fallbackNumber = Number(fallback);
        return Number.isFinite(fallbackNumber) ? fallbackNumber : undefined;
    }
    const number = Number.parseFloat(text.replace(/[^\d.]/g, ""));
    return Number.isFinite(number) ? number : undefined;
}

function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

// One column of the form: every booked stop plus an "+ Add" row. Pickups and
// destinations are independent lists, so a console run can book several
// pickups and several drops on the same trip.
function StopList({
    stops,
    idPrefix,
    baseLabel,
    placeholder,
    addLabel,
    accent,
    onChangeStop,
    onAddStop,
    onRemoveStop,
}) {
    return (
        <div className="flex flex-col gap-3">
            {stops.map((stop, index) => (
                <div key={stop.id} className="relative">
                    <LocationPicker
                        id={`${idPrefix}-${index + 1}`}
                        label={index === 0 ? baseLabel : `${baseLabel} ${index + 1}`}
                        placeholder={placeholder}
                        value={stop.value}
                        onChange={(next) => onChangeStop(index, next)}
                        accent={accent}
                    />
                    {index > 0 && (
                        <button
                            type="button"
                            onClick={() => onRemoveStop(index)}
                            aria-label={`Remove ${baseLabel.toLowerCase()} ${index + 1}`}
                            className="absolute top-0 right-0 inline-flex items-center gap-1 text-[11px] font-semibold text-danger transition-colors hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/25"
                        >
                            <X className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                            Remove
                        </button>
                    )}
                </div>
            ))}

            <button
                type="button"
                onClick={onAddStop}
                className="flex items-center justify-center gap-1.5 rounded-control border border-dashed border-line bg-surface px-3 py-2 text-[12px] font-semibold text-primary transition-colors hover:border-primary-border hover:bg-primary-soft/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
            >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                {addLabel}
            </button>
        </div>
    );
}

// Full-page trip capture (O3: POST /bookings) — same layout as the planner
// review screen, so "New trip" goes straight to a page instead of a popup.
export function NewOrderPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { can } = usePermissions();
    const canCreateCustomer = can("customers.create");
    const canConfirm = can("trips.convert");

    const initialCustomerId = searchParams.get("customerId") ?? "";

    const [form, setForm] = useState(() => {
        const customerId = initialCustomerId ? String(initialCustomerId) : "";
        const draft = customerId ? loadTripDraft() : null;
        if (draft) {
            clearTripDraft();
            return {
                ...createDefaults(customerId),
                ...draft,
                customerId,
                pickups: restoreStops(draft.pickups),
                destinations: restoreStops(draft.destinations),
            };
        }
        return createDefaults(customerId);
    });
    const [priceConfirmed, setPriceConfirmed] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(null); // "draft" | "confirm"
    const [confirmPriceOpen, setConfirmPriceOpen] = useState(false);
    const [customers, setCustomers] = useState(null);

    // Returning from "Add customer" may carry a notice (e.g. created).
    const notice = location.state?.notice;

    // Load ACTIVE customers (O3 requires an active customerId).
    useEffect(() => {
        let cancelled = false;
        customersApi.listCustomers({ page: 1, limit: 100, status: "ACTIVE" })
            .then(async ({ items }) => {
                const list = items ?? [];
                // Opened from a customer page: that customer may fall outside
                // the first 100 active rows, so fetch it to keep it preselected.
                if (
                    initialCustomerId &&
                    !list.some((customer) => String(customer.id) === String(initialCustomerId))
                ) {
                    try {
                        const extra = await customersApi.getCustomer(initialCustomerId);
                        if (extra?.id) list.unshift(extra);
                    } catch {
                        // Not found / inactive — the dropdown still works.
                    }
                }
                if (!cancelled) setCustomers(list);
            })
            .catch((fetchError) => {
                if (!cancelled) {
                    setCustomers([]);
                    setError(
                        errorMessage(
                            fetchError,
                            "Could not load customers. Check your connection and reload this page.",
                        ),
                    );
                }
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const updateStop = (listName, index, value) => {
        setForm((current) => ({
            ...current,
            [listName]: current[listName].map((stop, currentIndex) =>
                currentIndex === index ? { ...stop, value } : stop,
            ),
        }));
        setError("");
    };

    const addStop = (listName) => {
        setForm((current) => ({
            ...current,
            [listName]: [...current[listName], createStopEntry()],
        }));
        setError("");
    };

    const removeStop = (listName, index) => {
        setForm((current) => ({
            ...current,
            [listName]:
                current[listName].length > 1
                    ? current[listName].filter((_, currentIndex) => currentIndex !== index)
                    : current[listName],
        }));
        setError("");
    };

    const quote = useMemo(() => {
        const weight = Number.parseFloat(form.weight) || 0;
        const men = Number(form.men) || 0;
        const autoQuote = getOrderQuote({
            weight: String(weight),
            men,
            tripType: form.tripType,
        });
        return applyQuoteOverrides(autoQuote, form.priceBreakdown);
    }, [form.weight, form.men, form.tripType, form.priceBreakdown]);

    const updateBreakdown = (key, value) => {
        setForm((current) => ({
            ...current,
            priceBreakdown: {
                ...(current.priceBreakdown ?? {}),
                [key]: value,
            },
        }));
        setError("");
    };

    const selectedCustomer = useMemo(
        () =>
            (customers ?? []).find(
                (customer) => String(customer.id) === String(form.customerId),
            ) ?? null,
        [customers, form.customerId],
    );

    // No matching customer: stash the in-progress trip, then go create the
    // customer. The create page prefills the searched name and, on success,
    // returns to /orders/new?customerId=<new id> with the draft restored.
    const handleAddCustomer = (query) => {
        try {
            sessionStorage.setItem(TRIP_DRAFT_KEY, JSON.stringify(form));
        } catch {
            // Storage unavailable — continue without the draft.
        }
        navigate("/customers/new", {
            state: { prefillName: query || "", returnTo: "/orders/new" },
        });
    };

    // Shared validation + O3 body builder. Returns null (and sets `error`)
    // when the form is not ready to submit.
    const buildBody = () => {
        const pickupValues = form.pickups.map((stop) => stop.value);
        const destinationValues = form.destinations.map((stop) => stop.value);
        const tonnage = Number.parseFloat(form.weight);

        if (!form.customerId) {
            setError("Choose a customer for this trip.");
            return null;
        }
        if (
            pickupValues.some((stop) => !stop) ||
            destinationValues.some((stop) => !stop)
        ) {
            setError(
                "Pickup location and destination are required. Pick a location for every stop, or remove the empty ones.",
            );
            return null;
        }
        if (!Number.isFinite(tonnage) || tonnage <= 0) {
            setError("Enter the estimated tonnage (more than 0).");
            return null;
        }
        const pickupAt = new Date(form.pickupAt);
        if (Number.isNaN(pickupAt.getTime())) {
            setError("Enter a valid pickup date and time.");
            return null;
        }

        const pickups = pickupValues.map(normalizeStop);
        const destinations = destinationValues.map(normalizeStop);
        if ([...pickups, ...destinations].some((stop) => !stop.city || !stop.state)) {
            setError(
                "Every stop needs a city and state. Pick a search suggestion, or wait for the pin address to resolve, then try again.",
            );
            return null;
        }

        return {
            ...toBookingBody({
                loadingAt: pickupAt,
                routes: [{ pickups, dropoffs: destinations }],
                tonnage,
                goodsType: form.goodsType,
                manpower: Number(form.men) || 0,
                notes: form.notes,
            }),
            customerId: Number(form.customerId),
        };
    };

    const finishCreate = (created, message) => {
        clearTripDraft();
        dispatch(bumpRefreshKey());
        toast.success(message);
        navigate(`/orders/${created.bookingId}`);
    };

    // Save draft = create the trip in Planner review (PENDING_REVIEW), to be
    // priced later from the review screen.
    const saveDraft = async () => {
        const body = buildBody();
        if (!body) return;
        setBusy("draft");
        setError("");
        try {
            const created = await bookingsApi.createOrder(body);
            finishCreate(created, `Draft saved — ${created.id} is in Planner review.`);
        } catch (submitError) {
            setError(errorMessage(submitError, "Could not save the draft."));
        } finally {
            setBusy(null);
        }
    };

    const openConfirmPrice = () => {
        const body = buildBody();
        if (!body) return;
        const price = parsePriceOrDefault(form.price, quote.total);
        if (!Number.isFinite(price) || price < 0) {
            setError("Enter a valid trip price, or leave it empty to use the default total.");
            return;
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

    // Confirm price = create the trip directly as CONFIRMED (priced) in one call.
    const confirmPrice = async () => {
        const body = buildBody();
        if (!body) {
            setConfirmPriceOpen(false);
            return;
        }
        const price = parsePriceOrDefault(form.price, quote.total);
        if (!Number.isFinite(price) || price < 0) {
            setError("Enter a valid trip price, or leave it empty to use the default total.");
            setConfirmPriceOpen(false);
            return;
        }
        setBusy("confirm");
        setError("");
        try {
            const created = await bookingsApi.createOrder({
                ...body,
                tripType: TRIP_TYPE_TO_CODE[form.tripType] ?? form.tripType,
                price,
            });
            finishCreate(
                created,
                `Price confirmed — ${created.id} is priced. You can now assign a driver in Dispatch.`,
            );
        } catch (submitError) {
            setError(errorMessage(submitError, "Could not create the trip."));
        } finally {
            setConfirmPriceOpen(false);
            setBusy(null);
        }
    };

    const customerOptions = (customers ?? []).map((customer) => ({
        value: String(customer.id),
        label: customer.customerCode
            ? `${customer.displayName} (${customer.customerCode})`
            : customer.displayName,
    }));

    const contact = selectedCustomer
        ? {
            name: selectedCustomer.displayName,
            role: "Primary operation contact",
            phone:
                selectedCustomer.primaryPhone ??
                selectedCustomer.phone?.primaryPhone ??
                "",
            email: selectedCustomer.email ?? selectedCustomer.personal?.email ?? "",
        }
        : null;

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
                                New trip
                            </h1>
                            <StatusBadge tone={ORDER_STATUS_TONES.new}>New</StatusBadge>
                        </div>
                        <p className="m-0 mt-1 text-[12.5px] leading-5 text-ink-muted">
                            Enter the booking details received over the phone or email, then
                            confirm the price with the customer.
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => navigate("/orders")}
                            disabled={actionBusy}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={saveDraft}
                            loading={busy === "draft"}
                            disabled={actionBusy}
                        >
                            Save draft
                        </Button>
                        {canConfirm && (
                            <Button
                                size="sm"
                                onClick={openConfirmPrice}
                                loading={busy === "confirm"}
                                disabled={actionBusy}
                            >
                                Confirm price
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {notice && !error && (
                <div className="mb-4">
                    <Alert type="success">{notice}</Alert>
                </div>
            )}

            {error && (
                <div className="mb-4">
                    <Alert type="error">{error}</Alert>
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <Card className="overflow-hidden">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line-soft px-4 py-4 sm:px-5">
                            <div>
                                <h2 className="m-0 font-semibold text-ink">Booking details</h2>
                                <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                                    Verify every field with the customer before pricing.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="order-customer"
                                    className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                >
                                    Customer
                                </label>
                                {/* SearchableSelect, not a native <Select>: with ~100
                                    active customers the native popup renders every
                                    option and overflows past the viewport. */}
                                <SearchableSelect
                                    id="order-customer"
                                    label="Customer"
                                    placeholder={
                                        customers === null
                                            ? "Loading customers…"
                                            : "Select a customer"
                                    }
                                    value={form.customerId}
                                    onChange={(nextValue) => update("customerId", nextValue)}
                                    options={customerOptions}
                                    disabled={
                                        customers === null ||
                                        (customers.length === 0 && !canCreateCustomer)
                                    }
                                    emptyMessage="No active customers match your search."
                                    emptyActionLabel={(query) =>
                                        query ? `Add customer "${query}"` : "Add customer"
                                    }
                                    onEmptyAction={
                                        canCreateCustomer ? handleAddCustomer : undefined
                                    }
                                />
                                {selectedCustomer?.customerCode && (
                                    <p className="m-0 text-[11px] leading-4 text-ink-muted">
                                        Customer ID · {selectedCustomer.customerCode}
                                    </p>
                                )}
                                {customers !== null && customers.length === 0 && !error && (
                                    <p className="m-0 text-[11px] leading-4 text-ink-muted">
                                        {canCreateCustomer
                                            ? "No active customers yet. Use “Add customer” in the dropdown, then finish creating the trip."
                                            : "No active customers yet. Approve a customer first, then key in the trip."}
                                    </p>
                                )}
                            </div>

                            <TextField
                                id="order-pickup-at"
                                label="Pickup date & time"
                                type="datetime-local"
                                value={form.pickupAt}
                                onChange={(event) => update("pickupAt", event.target.value)}
                            />

                            <StopList
                                stops={form.pickups}
                                idPrefix="order-pickup"
                                baseLabel="Pickup location"
                                placeholder="Search pickup place, e.g. Taiping"
                                addLabel="Add pickup location"
                                onChangeStop={(index, next) =>
                                    updateStop("pickups", index, next)
                                }
                                onAddStop={() => addStop("pickups")}
                                onRemoveStop={(index) => removeStop("pickups", index)}
                            />

                            <StopList
                                stops={form.destinations}
                                idPrefix="order-destination"
                                baseLabel="Destination location"
                                placeholder="Search destination, e.g. Shah Alam"
                                addLabel="Add destination"
                                accent="#dc2626"
                                onChangeStop={(index, next) =>
                                    updateStop("destinations", index, next)
                                }
                                onAddStop={() => addStop("destinations")}
                                onRemoveStop={(index) => removeStop("destinations", index)}
                            />

                            <TextField
                                id="order-weight"
                                label="Estimated tonnage (t)"
                                type="number"
                                min="0.01"
                                step="any"
                                placeholder="e.g. 10"
                                value={form.weight}
                                onChange={(event) => update("weight", event.target.value)}
                            />

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="order-trip"
                                    className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                >
                                    Trip type
                                </label>
                                <Select
                                    id="order-trip"
                                    label="Trip type"
                                    value={form.tripType}
                                    onChange={(event) => update("tripType", event.target.value)}
                                    options={ORDER_TRIP_TYPE_OPTIONS}
                                />
                                {form.tripType === "Console" && (
                                    <p className="m-0 text-[11px] leading-4 text-ink-muted">
                                        Console run — add as many pickup and drop locations as
                                        needed; dispatch pairs them on one truck.
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="order-goods"
                                    className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                >
                                    Goods type
                                </label>
                                <Select
                                    id="order-goods"
                                    label="Goods type"
                                    value={form.goodsType}
                                    onChange={(event) => update("goodsType", event.target.value)}
                                    options={GOODS_OPTIONS}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="order-men"
                                    className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                >
                                    Manpower
                                </label>
                                <Select
                                    id="order-men"
                                    label="Manpower"
                                    value={form.men}
                                    onChange={(event) => update("men", event.target.value)}
                                    options={MANPOWER_OPTIONS}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5 sm:col-span-2">
                                <label
                                    htmlFor="order-notes"
                                    className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                >
                                    Planner notes
                                </label>
                                <textarea
                                    id="order-notes"
                                    rows={2}
                                    value={form.notes}
                                    onChange={(event) => update("notes", event.target.value)}
                                    placeholder="Anything the customer or driver should know"
                                    className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                                />
                            </div>
                        </div>
                    </Card>

                    {contact && <CustomerContactCard contact={contact} />}
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <TripPriceCard
                        quote={quote}
                        weight={form.weight ? `${form.weight} t` : ""}
                        tripType={form.tripType}
                        men={form.men}
                        price={form.price}
                        onPriceChange={(value) => update("price", value)}
                        breakdown={form.priceBreakdown}
                        onBreakdownChange={updateBreakdown}
                        priceConfirmed={priceConfirmed}
                        onToggleConfirmed={setPriceConfirmed}
                        readOnly={!canConfirm}
                    />
                </div>
            </div>

            <ConfirmDialog
                open={confirmPriceOpen}
                onClose={() => {
                    if (!actionBusy) setConfirmPriceOpen(false);
                }}
                onConfirm={confirmPrice}
                title="Confirm price with customer?"
                description="Only confirm after the customer has agreed to this price."
                confirmLabel="Yes, customer agreed"
                cancelLabel="Not yet"
                tone="primary"
                loading={busy === "confirm"}
            >
                <p className="m-0">
                    Has <strong>{selectedCustomer?.displayName || "the customer"}</strong>{" "}
                    agreed to{" "}
                    <strong>
                        {formatCurrency(parsePriceOrDefault(form.price, quote.total))}
                    </strong>{" "}
                    for this {form.tripType} trip?
                </p>
                <p className="m-0 mt-2">
                    Confirming creates the trip as <strong>Priced</strong> and sends it to{" "}
                    <strong>Dispatch</strong>, where a driver &amp; truck are assigned. The
                    driver will not be assigned yet — that is the next step, on the Dispatch
                    page.
                </p>
            </ConfirmDialog>
        </div>
    );
}

export default NewOrderPage;
