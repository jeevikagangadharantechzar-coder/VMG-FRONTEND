import { useState } from "react";
import { useDispatch } from "react-redux";
import { addOrder } from "../../store/slices/ordersSlice";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
import { TextField } from "../ui/TextField";

const GOODS_OPTIONS = [
    { value: "Pallet", label: "Pallet" },
    { value: "Bag", label: "Bag" },
    { value: "Loose", label: "Loose" },
];

const TRIP_OPTIONS = [
    { value: "1 way", label: "1 way" },
    { value: "2 way", label: "2 way" },
];

function todayISO() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function createDefaults() {
    return {
        customer: "",
        pickupDate: todayISO(),
        pickupTime: "09:00",
        from: "",
        to: "",
        weight: "",
        goodsType: "Pallet",
        tripType: "1 way",
        men: "2",
    };
}

//  Planner-side order capture. Adds the order to the Redux list as "new" so the Orders table and sidebar badge update immediately.

export function NewOrderDialog({ open, onClose, onCreated }) {
    const dispatch = useDispatch();
    const [form, setForm] = useState(createDefaults);
    const [error, setError] = useState("");

    const closeDialog = () => {
        setForm(createDefaults());
        setError("");
        onClose();
    };

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (!form.customer.trim() || !form.from.trim() || !form.to.trim()) {
            setError("Customer, pickup location and destination are required.");
            return;
        }

        const pickupAt = new Date(
            `${form.pickupDate}T${form.pickupTime || "09:00"}:00`,
        );

        if (Number.isNaN(pickupAt.getTime())) {
            setError("Enter a valid pickup date and time.");
            return;
        }

        const action = dispatch(
            addOrder({
                customer: form.customer.trim(),
                pickupAt: pickupAt.toISOString(),
                from: form.from.trim(),
                to: form.to.trim(),
                weight: form.weight.trim() || "—",
                goodsType: form.goodsType,
                tripType: form.tripType,
                men: Number(form.men) || 1,
            }),
        );

        closeDialog();
        onCreated?.(action.payload.id);
    };

    return (
        <Modal
            open={open}
            onClose={closeDialog}
            title="New order"
            description="Key in a booking request received over the phone or email."
            footer={
                <>
                    <Button variant="secondary" onClick={closeDialog}>
                        Cancel
                    </Button>
                    <Button type="submit" form="new-order-form">
                        Create order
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
                <TextField
                    id="order-customer"
                    label="Customer"
                    placeholder="e.g. Chuan Sin Sdn Bhd"
                    value={form.customer}
                    onChange={(event) => update("customer", event.target.value)}
                    autoFocus
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="order-pickup-date"
                        label="Pickup date"
                        type="date"
                        value={form.pickupDate}
                        onChange={(event) => update("pickupDate", event.target.value)}
                    />
                    <TextField
                        id="order-pickup-time"
                        label="Pickup time"
                        type="time"
                        value={form.pickupTime}
                        onChange={(event) => update("pickupTime", event.target.value)}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="order-from"
                        label="Pickup location"
                        placeholder="e.g. Taiping"
                        value={form.from}
                        onChange={(event) => update("from", event.target.value)}
                    />
                    <TextField
                        id="order-to"
                        label="Destination"
                        placeholder="e.g. Shah Alam"
                        value={form.to}
                        onChange={(event) => update("to", event.target.value)}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="order-weight"
                        label="Load weight"
                        placeholder="e.g. 12 t"
                        value={form.weight}
                        onChange={(event) => update("weight", event.target.value)}
                    />
                    <TextField
                        id="order-men"
                        label="Manpower"
                        type="number"
                        min="1"
                        max="6"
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
                            options={TRIP_OPTIONS}
                        />
                    </div>
                </div>

                {error && (
                    <p className="m-0 rounded-control bg-danger-soft px-3 py-2 text-[12px] text-danger">
                        {error}
                    </p>
                )}
            </form>
        </Modal>
    );
}
