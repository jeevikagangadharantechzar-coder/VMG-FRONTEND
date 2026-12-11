import { Calculator, Save } from "lucide-react";
import { useState } from "react";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import {
    calculateSalaryPreview,
    formatCurrency,
    getSetting,
    normalizeSalaryFormula,
    toNumber,
} from "../../utils/settings";
import { SettingsCard } from "./SettingsCard";

const LABELS = {
    basePerTrip: "Base pay per trip",
    perKm: "Rate per km",
    perTon: "Rate per ton",
    manpowerAllowance: "Manpower allowance",
    nightBonusPercent: "Night trip bonus",
    minimumPayout: "Minimum payout",
};

function toForm(settings) {
    const formula = normalizeSalaryFormula(
        getSetting(settings, "salary.formula", null),
    );
    return Object.fromEntries(
        Object.entries(formula).map(([key, value]) => [key, String(value)]),
    );
}

function PreviewRow({ label, value, strong = false }) {
    return (
        <div className="flex items-baseline justify-between gap-3 py-1.5">
            <span
                className={
                    strong
                        ? "text-[12.5px] font-semibold text-ink"
                        : "text-[12px] text-ink-soft"
                }
            >
                {label}
            </span>
            <span
                className={
                    strong
                        ? "text-[12.5px] font-semibold text-ink"
                        : "text-[12px] font-medium text-ink"
                }
            >
                {value}
            </span>
        </div>
    );
}

/** Driver salary formula with a live example calculation. */
export function SalaryFormulaTab({ settings, loading, onSave, canUpdate }) {
    const [form, setForm] = useState(() => toForm(settings));
    const [sample, setSample] = useState({
        distanceKm: "220",
        tons: "12",
        workers: "2",
        night: true,
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setNotice("");
    };

    const numericForm = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [key, toNumber(value)]),
    );
    const preview = calculateSalaryPreview(numericForm, {
        distanceKm: toNumber(sample.distanceKm),
        tons: toNumber(sample.tons),
        workers: toNumber(sample.workers),
        night: sample.night,
    });

    const handleSubmit = async (event) => {
        event.preventDefault();

        const invalid = Object.entries(numericForm).find(([key, value]) => {
            if (!Number.isFinite(value) || value < 0) return true;
            if (key === "nightBonusPercent") return value > 100;
            return false;
        });
        if (invalid) {
            setError(`${LABELS[invalid[0]]} must be a valid positive number.`);
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            await onSave({ "salary.formula": numericForm });
            setNotice("Salary formula saved.");
        } catch (requestError) {
            setError(requestError.message || "Unable to save the salary formula.");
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

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <SettingsCard
                    title="Driver salary formula"
                    description="Rates used when the salary module generates a driver pay batch."
                    actions={
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
                            <Calculator className="h-3 w-3" strokeWidth={2.4} />
                            Per trip
                        </span>
                    }
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <TextField
                            id="salary-base"
                            label="Base pay per trip (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.basePerTrip}
                            onChange={(event) => update("basePerTrip", event.target.value)}
                            hint="Paid for every completed trip."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="salary-per-km"
                            label="Rate per km (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.perKm}
                            onChange={(event) => update("perKm", event.target.value)}
                            hint="Multiplied by the trip distance."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="salary-per-ton"
                            label="Rate per ton (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.perTon}
                            onChange={(event) => update("perTon", event.target.value)}
                            hint="Multiplied by the load tonnage."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="salary-manpower"
                            label="Manpower allowance (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.manpowerAllowance}
                            onChange={(event) =>
                                update("manpowerAllowance", event.target.value)
                            }
                            hint="Paid per worker on the trip."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="salary-night-bonus"
                            label="Night trip bonus (%)"
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={form.nightBonusPercent}
                            onChange={(event) =>
                                update("nightBonusPercent", event.target.value)
                            }
                            hint="Applied to the subtotal for night trips."
                            disabled={loading || !canUpdate}
                        />
                        <TextField
                            id="salary-minimum"
                            label="Minimum payout (RM)"
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.minimumPayout}
                            onChange={(event) => update("minimumPayout", event.target.value)}
                            hint="Floor for any single trip payout."
                            disabled={loading || !canUpdate}
                        />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3.5">
                        <p className="m-0 text-[11.5px] leading-4 text-ink-muted">
                            Paid = base + distance + tonnage + manpower + night bonus.
                        </p>
                        <Button
                            type="submit"
                            loading={saving}
                            disabled={loading || !canUpdate}
                        >
                            <Save className="h-4 w-4" strokeWidth={2.2} />
                            Save formula
                        </Button>
                    </div>
                </SettingsCard>

                <SettingsCard
                    title="Live example"
                    description="Try the formula with a sample trip."
                    className="xl:sticky xl:top-[88px] xl:self-start"
                >
                    <div className="grid grid-cols-2 gap-3">
                        <TextField
                            id="sample-distance"
                            label="Distance (km)"
                            type="number"
                            min="0"
                            value={sample.distanceKm}
                            onChange={(event) =>
                                setSample((current) => ({
                                    ...current,
                                    distanceKm: event.target.value,
                                }))
                            }
                            className="[&_input]:h-9 [&_input]:text-[13px]"
                        />
                        <TextField
                            id="sample-tons"
                            label="Load (tons)"
                            type="number"
                            min="0"
                            value={sample.tons}
                            onChange={(event) =>
                                setSample((current) => ({
                                    ...current,
                                    tons: event.target.value,
                                }))
                            }
                            className="[&_input]:h-9 [&_input]:text-[13px]"
                        />
                        <TextField
                            id="sample-workers"
                            label="Workers"
                            type="number"
                            min="0"
                            value={sample.workers}
                            onChange={(event) =>
                                setSample((current) => ({
                                    ...current,
                                    workers: event.target.value,
                                }))
                            }
                            className="[&_input]:h-9 [&_input]:text-[13px]"
                        />
                        <div className="flex items-end pb-1">
                            <div className="flex w-full items-center justify-between gap-2 rounded-control border border-line-soft px-3 py-2">
                                <span className="text-[12px] font-medium text-ink-soft">
                                    Night trip
                                </span>
                                <ToggleSwitch
                                    id="sample-night"
                                    label="Night trip"
                                    checked={sample.night}
                                    onChange={(value) =>
                                        setSample((current) => ({ ...current, night: value }))
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 border-t border-line-soft pt-3">
                        <PreviewRow
                            label={`Base pay`}
                            value={formatCurrency(preview.base)}
                        />
                        <PreviewRow
                            label={`Distance · ${sample.distanceKm || 0} km`}
                            value={formatCurrency(preview.distance)}
                        />
                        <PreviewRow
                            label={`Tonnage · ${sample.tons || 0} t`}
                            value={formatCurrency(preview.load)}
                        />
                        <PreviewRow
                            label={`Manpower · ${sample.workers || 0} workers`}
                            value={formatCurrency(preview.manpower)}
                        />
                        <div className="my-1.5 border-t border-line-soft" />
                        <PreviewRow
                            label="Subtotal"
                            value={formatCurrency(preview.subtotal)}
                        />
                        <PreviewRow
                            label={`Night bonus · ${numericForm.nightBonusPercent || 0}%`}
                            value={formatCurrency(preview.nightBonus)}
                        />
                        {preview.minimumApplied && (
                            <p className="m-0 mt-1 rounded-control bg-warning-soft px-2.5 py-1.5 text-[11px] text-warning">
                                Minimum payout of {formatCurrency(numericForm.minimumPayout)} applied.
                            </p>
                        )}
                        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-line-soft pt-2.5">
                            <span className="text-[10.5px] font-bold tracking-[0.06em] text-ink-muted uppercase">
                                Driver payout
                            </span>
                            <span className="text-[19px] leading-6 font-bold tracking-[-0.02em] text-primary">
                                {formatCurrency(preview.total)}
                            </span>
                        </div>
                    </div>
                </SettingsCard>
            </div>
        </form>
    );
}
