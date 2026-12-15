import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { createOrder, toBookingBody, TRIP_TYPE_TO_CODE } from "../../api/bookingsApi";
import { listCustomers } from "../../api/customersApi";
import { ORDER_TRIP_TYPE_OPTIONS } from "../../utils/orders";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { SearchableSelect } from "../ui/SearchableSelect";
import { Select } from "../ui/Select";
import { TextField } from "../ui/TextField";
import { LocationPicker } from "./LocationPicker";

const GOODS_OPTIONS = [
    { value: "Pallet", label: "Pallet" },
    { value: "Bag", label: "Bag" },
    { value: "Loose", label: "Loose" },
];

function todayISO() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

// Local current time as HH:MM for the <input type="time"> value.
function nowTime() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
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

function createDefaults(customerId = "") {
    return {
        customerId,
        pickupDate: todayISO(),
        // Default date is today, so default the time to the current time
        // instead of a fixed 09:00 (which is often already in the past).
        pickupTime: nowTime(),
        pickups: [createStopEntry()],
        destinations: [createStopEntry()],
        weight: "",
        goodsType: "Pallet",
        tripType: "1 way",
        price: "",
        men: "0",
    };
}

// One column of the form: every booked stop plus an "+ Add" row. Pickups and
// destinations are independent lists, so a console run can book several
// pickups and several drops on the same order.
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

// Planner-side order capture (O3: POST /bookings). Orders can only be
// created for ACTIVE customers, so the customer field is a dropdown of
// active customers rather than free text.

export function NewOrderDialog({ open, onClose, onCreated, initialCustomerId = null }) {
    const [form, setForm] = useState(createDefaults);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [customers, setCustomers] = useState(null);

    // Fresh form (with the preselected customer, if any) each time the
    // dialog opens — adjusted during render per the React docs pattern.
    const [wasOpen, setWasOpen] = useState(false);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (open) {
            setForm(createDefaults(initialCustomerId ? String(initialCustomerId) : ""));
            setError("");
        }
    }

    // Load ACTIVE customers when the dialog opens (O3 requirement).
    useEffect(() => {
        if (!open) return undefined;
        let cancelled = false;
        listCustomers({ page: 1, limit: 100, status: "ACTIVE" })
            .then(({ items }) => {
                if (!cancelled) setCustomers(items ?? []);
            })
            .catch((fetchError) => {
                if (!cancelled) {
                    setCustomers([]);
                    setError(
                        fetchError?.message ||
                            "Could not load customers. Check your connection and reopen this dialog.",
                    );
                }
            });
        return () => {
            cancelled = true;
        };
    }, [open]);

    const closeDialog = () => {
        if (submitting) return;
        setForm(createDefaults());
        setError("");
        onClose();
    };

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    // Selecting today snaps the pickup time to the current time; selecting
    // any other date leaves the entered time untouched.
    const updatePickupDate = (value) => {
        setForm((current) => ({
            ...current,
            pickupDate: value,
            ...(value === todayISO() ? { pickupTime: nowTime() } : {}),
        }));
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

    const handleSubmit = async (event) => {
        event.preventDefault();

        const pickupValues = form.pickups.map((stop) => stop.value);
        const destinationValues = form.destinations.map((stop) => stop.value);
        const tonnage = Number.parseFloat(form.weight);
        const priceValue = form.price.trim() === "" ? null : Number(form.price);

        if (!form.customerId) {
            setError("Choose a customer for this trip.");
            return;
        }
        if (
            pickupValues.some((stop) => !stop) ||
            destinationValues.some((stop) => !stop)
        ) {
            setError(
                "Pickup location and destination are required. Pick a location for every stop, or remove the empty ones.",
            );
            return;
        }
        if (!Number.isFinite(tonnage) || tonnage <= 0) {
            setError("Enter the estimated tonnage (more than 0).");
            return;
        }
        if (priceValue !== null && (!Number.isFinite(priceValue) || priceValue < 0)) {
            setError("Price must be 0 or more, or leave it empty to price later.");
            return;
        }

        const pickupTime =
            form.pickupTime ||
            (form.pickupDate === todayISO() ? nowTime() : "09:00");
        const pickupAt = new Date(`${form.pickupDate}T${pickupTime}:00`);

        if (Number.isNaN(pickupAt.getTime())) {
            setError("Enter a valid pickup date and time.");
            return;
        }

        const pickups = pickupValues.map(normalizeStop);
        const destinations = destinationValues.map(normalizeStop);

        if ([...pickups, ...destinations].some((stop) => !stop.city || !stop.state)) {
            setError(
                "Every stop needs a city and state. Pick a search suggestion, or wait for the pin address to resolve, then try again.",
            );
            return;
        }

        const body = {
            ...toBookingBody({
                loadingAt: pickupAt,
                routes: [{ pickups, dropoffs: destinations }],
                tonnage,
                goodsType: form.goodsType,
                manpower: Number(form.men) || 0,
                notes: "",
            }),
            customerId: Number(form.customerId),
            // Priced straight away only when a price is entered — the API
            // requires tripType and price together (starts CONFIRMED).
            ...(priceValue !== null
                ? { tripType: TRIP_TYPE_TO_CODE[form.tripType], price: priceValue }
                : {}),
        };

        setSubmitting(true);
        setError("");
        try {
            const created = await createOrder(body);
            setForm(createDefaults());
            onClose();
            onCreated?.(created.bookingId);
        } catch (submitError) {
            const fieldErrors = submitError?.errors
                ?.map((entry) => entry.message)
                .filter(Boolean)
                .join(" ");
            setError(fieldErrors || submitError?.message || "Could not create the trip.");
        } finally {
            setSubmitting(false);
        }
    };

    const customerOptions = (customers ?? []).map((customer) => ({
        value: String(customer.id),
        label: customer.customerCode
            ? `${customer.displayName} (${customer.customerCode})`
            : customer.displayName,
    }));

    return (
        <Modal
            open={open}
            onClose={closeDialog}
            size="xl"
            title="New trip"
            description="Key in a booking request received over the phone or email."
            footer={
                <>
                    <Button variant="secondary" onClick={closeDialog} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" form="new-order-form" loading={submitting}>
                        Create trip
                    </Button>
                </>
            }
        >
            <form
                id="new-order-form"
                className="flex flex-col gap-4"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="order-customer"
                        className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                    >
                        Customer
                    </label>
                    {/* SearchableSelect, not a native <Select>: with ~100
                        active customers the native popup rendered every
                        option and overflowed past the bottom of the modal.
                        This panel is capped (max-h-56) and scrolls. */}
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
                        disabled={customers === null || customers?.length === 0}
                        emptyMessage="No active customers match your search."
                    />
                    {customers !== null && customers.length === 0 && !error && (
                        <p className="m-0 text-[11px] leading-4 text-ink-muted">
                            No active customers yet. Approve a customer first, then key in
                            the trip.
                        </p>
                    )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="order-pickup-date"
                        label="Pickup date"
                        type="date"
                        value={form.pickupDate}
                        onChange={(event) => updatePickupDate(event.target.value)}
                    />
                    <TextField
                        id="order-pickup-time"
                        label="Pickup time"
                        type="time"
                        value={form.pickupTime}
                        onChange={(event) => update("pickupTime", event.target.value)}
                    />
                </div>

                <div className="grid items-start gap-3 sm:grid-cols-2">
                    <StopList
                        stops={form.pickups}
                        idPrefix="order-pickup"
                        baseLabel="Pickup location"
                        placeholder="Search pickup place, e.g. Taiping"
                        addLabel="Add pickup location"
                        onChangeStop={(index, next) => updateStop("pickups", index, next)}
                        onAddStop={() => addStop("pickups")}
                        onRemoveStop={(index) => removeStop("pickups", index)}
                    />
                    <StopList
                        stops={form.destinations}
                        idPrefix="order-destination"
                        baseLabel="Destination"
                        placeholder="Search destination, e.g. Shah Alam"
                        addLabel="Add destination"
                        accent="#dc2626"
                        onChangeStop={(index, next) =>
                            updateStop("destinations", index, next)
                        }
                        onAddStop={() => addStop("destinations")}
                        onRemoveStop={(index) => removeStop("destinations", index)}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="order-weight"
                        label="Load weight (t)"
                        type="number"
                        min="0.01"
                        step="any"
                        placeholder="e.g. 12"
                        value={form.weight}
                        onChange={(event) => update("weight", event.target.value)}
                    />
                    <TextField
                        id="order-men"
                        label="Manpower"
                        type="number"
                        min="0"
                        max="20"
                        value={form.men}
                        onChange={(event) => update("men", event.target.value)}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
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
                                Console run — add as many pickup and drop
                                locations as needed; dispatch pairs them on one
                                truck.
                            </p>
                        )}
                    </div>
                </div>

                <TextField
                    id="order-price"
                    label="Price (RM)"
                    inputMode="decimal"
                    placeholder="Optional — leave empty to price at review"
                    value={form.price}
                    onChange={(event) => update("price", event.target.value)}
                    hint="When filled, the trip starts as Priced with this trip type."
                />

                {error && (
                    <p className="m-0 rounded-control bg-danger-soft px-3 py-2 text-[12px] text-danger">
                        {error}
                    </p>
                )}
            </form>
        </Modal>
    );
}
