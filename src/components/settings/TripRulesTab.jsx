import { Save } from "lucide-react";
import { useState } from "react";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import {
    GOODS_TYPE_OPTIONS,
    TRIP_TYPE_OPTIONS,
    getSetting,
    normalizeStringList,
    toNumber,
} from "../../utils/settings";
import { OptionChip } from "./OptionChip";
import { SettingsCard } from "./SettingsCard";

function toForm(settings) {
    return {
        pickupEarlyMinutes: String(
            getSetting(settings, "trip.pickup_early_minutes", 60),
        ),
        driverRejectWindowHours: String(
            getSetting(settings, "trip.driver_reject_window_hours", 3),
        ),
        reminderIntervalHours: String(
            getSetting(settings, "pod.reminder_interval_hours", 24),
        ),
        blockAssignmentWhenPending: Boolean(
            getSetting(settings, "pod.block_assignment_when_pending", true),
        ),
        tripTypes: normalizeStringList(
            getSetting(settings, "trip.trip_types", null),
            TRIP_TYPE_OPTIONS.map((option) => option.value),
        ),
        goodsTypes: normalizeStringList(
            getSetting(settings, "trip.goods_types", null),
            GOODS_TYPE_OPTIONS.map((option) => option.value),
        ),
    };
}

function toggleValue(list, value) {
    return list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value];
}

/** Trip timing, POD rules and the trip/goods catalogues. */
export function TripRulesTab({
    settings,
    loading,
    onSave,
    canUpdate,
}) {
    const [form, setForm] = useState(() => toForm(settings));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setNotice("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const pickup = toNumber(form.pickupEarlyMinutes, -1);
        const rejectWindow = toNumber(form.driverRejectWindowHours, -1);
        const reminder = toNumber(form.reminderIntervalHours, -1);

        if (pickup < 0 || pickup > 1440) {
            setError("Pickup lead time must be between 0 and 1,440 minutes.");
            return;
        }
        if (rejectWindow < 0 || rejectWindow > 72) {
            setError("Driver reject window must be between 0 and 72 hours.");
            return;
        }
        if (reminder < 1 || reminder > 720) {
            setError("POD reminder interval must be between 1 and 720 hours.");
            return;
        }
        if (form.tripTypes.length === 0) {
            setError("Keep at least one trip type enabled.");
            return;
        }
        if (form.goodsTypes.length === 0) {
            setError("Keep at least one goods type enabled.");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            await onSave({
                "trip.pickup_early_minutes": pickup,
                "trip.driver_reject_window_hours": rejectWindow,
                "trip.trip_types": form.tripTypes,
                "trip.goods_types": form.goodsTypes,
                "pod.reminder_interval_hours": reminder,
                "pod.block_assignment_when_pending":
                    form.blockAssignmentWhenPending,
            });
            setNotice("Trip rules saved.");
        } catch (requestError) {
            setError(requestError.message || "Unable to save the trip rules.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {(error || notice) && (
                <div>
                    {error ? (
                        <Alert type="error">{error}</Alert>
                    ) : (
                        <Alert type="success">{notice}</Alert>
                    )}
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-2">
                <SettingsCard
                    title="Driver timing"
                    description="How early drivers should arrive and how long they have to respond."
                >
                    <div className="grid gap-4">
                        <TextField
                            id="trip-pickup-early"
                            label="Reach pickup before loading"
                            type="number"
                            min="0"
                            max="1440"
                            value={form.pickupEarlyMinutes}
                            onChange={(event) =>
                                update("pickupEarlyMinutes", event.target.value)
                            }
                            hint="Minutes before the pickup slot. Default 60."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="trip-reject-window"
                            label="Driver reject window"
                            type="number"
                            min="0"
                            max="72"
                            value={form.driverRejectWindowHours}
                            onChange={(event) =>
                                update("driverRejectWindowHours", event.target.value)
                            }
                            hint="Hours a driver has to reject an assigned trip."
                            disabled={loading || !canUpdate}
                        />
                    </div>
                </SettingsCard>

                <SettingsCard
                    title="POD rules"
                    description="Controls for proof-of-delivery reminders and follow-up work."
                >
                    <div className="grid gap-4">
                        <TextField
                            id="pod-reminder-interval"
                            label="POD reminder interval"
                            type="number"
                            min="1"
                            max="720"
                            value={form.reminderIntervalHours}
                            onChange={(event) =>
                                update("reminderIntervalHours", event.target.value)
                            }
                            hint="Hours between reminders while a POD is pending."
                            disabled={loading || !canUpdate}
                        />

                        <div className="flex items-start justify-between gap-4 rounded-lg border border-line-soft bg-surface-subtle px-3.5 py-3">
                            <div className="min-w-0">
                                <p className="m-0 text-[13px] font-semibold text-ink">
                                    Block new trips while POD is pending
                                </p>
                                <p className="m-0 mt-0.5 text-[12px] leading-[18px] text-ink-muted">
                                    Drivers must clear an outstanding POD before taking another
                                    trip.
                                </p>
                            </div>
                            <ToggleSwitch
                                id="pod-block-assignment"
                                label="Block new trips while POD is pending"
                                checked={form.blockAssignmentWhenPending}
                                onChange={(value) =>
                                    update("blockAssignmentWhenPending", value)
                                }
                                disabled={loading || !canUpdate}
                            />
                        </div>
                    </div>
                </SettingsCard>

                <SettingsCard
                    title="Trip types"
                    description="The trip types planners can choose when pricing an order."
                >
                    <div className="flex flex-wrap gap-2">
                        {TRIP_TYPE_OPTIONS.map((option) => (
                            <OptionChip
                                key={option.value}
                                selected={form.tripTypes.includes(option.value)}
                                onClick={() =>
                                    update("tripTypes", toggleValue(form.tripTypes, option.value))
                                }
                                disabled={loading || !canUpdate}
                            >
                                {option.label}
                            </OptionChip>
                        ))}
                    </div>
                    <p className="m-0 mt-3 text-[11.5px] leading-4 text-ink-muted">
                        Disabled types stop appearing in the order and dispatch forms.
                    </p>
                </SettingsCard>

                <SettingsCard
                    title="Goods types"
                    description="The load categories shown to customers and planners."
                >
                    <div className="flex flex-wrap gap-2">
                        {GOODS_TYPE_OPTIONS.map((option) => (
                            <OptionChip
                                key={option.value}
                                selected={form.goodsTypes.includes(option.value)}
                                onClick={() =>
                                    update(
                                        "goodsTypes",
                                        toggleValue(form.goodsTypes, option.value),
                                    )
                                }
                                disabled={loading || !canUpdate}
                            >
                                {option.label}
                            </OptionChip>
                        ))}
                    </div>
                    <p className="m-0 mt-3 text-[11.5px] leading-4 text-ink-muted">
                        Customers pick from this list when they submit a booking.
                    </p>
                </SettingsCard>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft bg-surface px-4 py-3">
                <p className="m-0 text-[11.5px] text-ink-muted">
                    Changes apply to new orders, assignments and POD reminders.
                </p>
                <Button type="submit" loading={saving} disabled={loading || !canUpdate}>
                    <Save className="h-4 w-4" strokeWidth={2.2} />
                    Save trip rules
                </Button>
            </div>
        </form>
    );
}
