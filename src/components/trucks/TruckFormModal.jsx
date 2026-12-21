import { useEffect, useState } from "react";
import { trucksApi } from "../../api/trucksApi";
import {
    formatTruckType,
    isValidTruckNo,
} from "../../utils/trucks";
import { SelectField } from "../settings/shared/SelectField";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { LoadingBlock } from "../ui/LoadingBlock";
import { Modal } from "../ui/Modal";
import { TextField } from "../ui/TextField";

const EMPTY_FORM = {
    truckNo: "",
    type: "",
    capacityTonnes: "",
    roadTaxExpiry: "",
    insuranceExpiry: "",
    notes: "",
};

function toForm(truck, truckTypes) {
    if (!truck) {
        return { ...EMPTY_FORM, type: truckTypes?.[0] ?? "" };
    }
    return {
        truckNo: truck.truckNo ?? "",
        type: truck.type ?? truckTypes?.[0] ?? "",
        capacityTonnes:
            truck.capacityTonnes === undefined || truck.capacityTonnes === null
                ? ""
                : String(truck.capacityTonnes),
        roadTaxExpiry: truck.roadTaxExpiry ?? "",
        insuranceExpiry: truck.insuranceExpiry ?? "",
        notes: truck.notes ?? "",
    };
}

// Backend validation failures arrive as field errors ("Validation failed"
// + per-field messages); prefer those over the generic message.
function errorMessage(error, fallback) {
    const fieldErrors = error?.errors
        ?.map((entry) => entry.message)
        .filter(Boolean)
        .join(" ");
    return fieldErrors || error?.message || fallback;
}

/**
 * Add / edit a truck (POST /trucks, PUT /trucks/:id). Status is not part
 * of this form — the backend only accepts it on create/PATCH
 * /trucks/:id/status, so maintenance/activate lives in TruckStatusDialog.
 * Editing reloads the record via GET /trucks/:id so the form never saves
 * over stale row data. Dates left blank clear the stored expiry on edit.
 */
export function TruckFormModal({
    open,
    mode = "create",
    truck,
    truckTypes = [],
    onClose,
    onSaved,
}) {
    const isEdit = mode === "edit";
    const [form, setForm] = useState(() => toForm(isEdit ? truck : null, truckTypes));
    const [loadingTruck, setLoadingTruck] = useState(isEdit);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isEdit || !truck?.id) return undefined;
        let cancelled = false;
        // loadingTruck starts true on mount (edit mode) — no sync setState.
        trucksApi.getTruck(truck.id)
            .then((fresh) => {
                if (!cancelled && fresh) setForm(toForm(fresh, truckTypes));
            })
            .catch((loadError) => {
                if (!cancelled) {
                    setError(
                        errorMessage(loadError, "Could not load this truck."),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingTruck(false);
            });
        return () => {
            cancelled = true;
        };
        // truckTypes is read for the create-mode default only; the edit
        // refetch must not rerun when the settings list resolves.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEdit, truck?.id]);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const validate = () => {
        if (!isValidTruckNo(form.truckNo)) {
            return "Enter the truck number as shown on the plate (letters, numbers, spaces or -).";
        }
        if (!form.type) {
            return "Choose a truck type.";
        }
        const capacity = Number(form.capacityTonnes);
        if (!form.capacityTonnes || !Number.isFinite(capacity) || capacity <= 0) {
            return "Enter a capacity in tonnes greater than 0.";
        }
        if (capacity > 1000) {
            return "Capacity must be 1000 tonnes or less.";
        }
        if (form.notes.trim().length > 500) {
            return "Notes must be 500 characters or fewer.";
        }
        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const message = validate();
        if (message) {
            setError(message);
            return;
        }

        setSaving(true);
        setError("");

        const payload = {
            truckNo: form.truckNo.trim(),
            type: form.type,
            capacityTonnes: Number(form.capacityTonnes),
            // "" on edit clears the date; the validator treats it as null.
            roadTaxExpiry: form.roadTaxExpiry || null,
            insuranceExpiry: form.insuranceExpiry || null,
            notes: form.notes.trim() || null,
        };

        try {
            if (isEdit) {
                const updated = await trucksApi.updateTruck(truck.id, payload);
                onSaved?.(
                    updated,
                    `${updated?.truckNo ?? payload.truckNo} updated.`,
                );
            } else {
                const created = await trucksApi.createTruck(payload);
                onSaved?.(
                    created,
                    `${created?.truckNo ?? payload.truckNo} added to the fleet.`,
                );
            }
            onClose();
        } catch (requestError) {
            setError(errorMessage(requestError, "Unable to save this truck."));
        } finally {
            setSaving(false);
        }
    };

    // Keep the truck's current type selectable even if an admin has since
    // removed it from the `truck.types` setting.
    const typeOptions = [...truckTypes];
    if (form.type && !typeOptions.includes(form.type)) typeOptions.unshift(form.type);

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={isEdit ? "Edit truck" : "Add truck"}
            description={
                isEdit
                    ? "Update the truck's plate, capacity or document expiries."
                    : "Register a truck so planners can assign it to trips."
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="truck-form"
                        loading={saving}
                        disabled={loadingTruck}
                    >
                        {isEdit ? "Save changes" : "Add truck"}
                    </Button>
                </>
            }
        >
            {loadingTruck ? (
                <LoadingBlock label="Loading truck…" />
            ) : (
                <form
                    id="truck-form"
                    className="flex flex-col gap-4"
                    onSubmit={handleSubmit}
                >
                    {error && <Alert type="error">{error}</Alert>}

                    <TextField
                        id="truck-no"
                        label="Truck number"
                        placeholder="e.g. WXY 4821"
                        value={form.truckNo}
                        onChange={(event) => update("truckNo", event.target.value)}
                        autoFocus
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <SelectField
                            id="truck-type"
                            label="Type"
                            value={form.type}
                            onChange={(event) => update("type", event.target.value)}
                            options={typeOptions.map((code) => ({
                                value: code,
                                label: formatTruckType(code),
                            }))}
                        />
                        <TextField
                            id="truck-capacity"
                            label="Capacity (tonnes)"
                            type="number"
                            min="0"
                            step="0.5"
                            placeholder="e.g. 10"
                            value={form.capacityTonnes}
                            onChange={(event) =>
                                update("capacityTonnes", event.target.value)
                            }
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <TextField
                            id="truck-road-tax-expiry"
                            label="Road tax expiry (optional)"
                            type="date"
                            value={form.roadTaxExpiry}
                            onChange={(event) =>
                                update("roadTaxExpiry", event.target.value)
                            }
                        />
                        <TextField
                            id="truck-insurance-expiry"
                            label="Insurance expiry (optional)"
                            type="date"
                            value={form.insuranceExpiry}
                            onChange={(event) =>
                                update("insuranceExpiry", event.target.value)
                            }
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="truck-notes"
                            className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                        >
                            Notes (optional)
                        </label>
                        <textarea
                            id="truck-notes"
                            rows={3}
                            maxLength={500}
                            value={form.notes}
                            onChange={(event) => update("notes", event.target.value)}
                            placeholder="e.g. Hand jack, forklift-ready"
                            className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                        />
                        <p className="m-0 text-[13px] leading-4 text-ink-muted">
                            Equipment or anything planners should know about this truck.
                        </p>
                    </div>

                    {!isEdit && (
                        <p className="m-0 text-[13px] leading-4 text-ink-muted">
                            The truck starts as{" "}
                            <strong className="text-ink-soft">Active</strong> and
                            available for assignment. Send it under maintenance
                            from the table when needed.
                        </p>
                    )}
                </form>
            )}
        </Modal>
    );
}
