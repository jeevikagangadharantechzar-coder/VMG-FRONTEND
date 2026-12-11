import { useState } from "react";
import { Save } from "lucide-react";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { TextField } from "../ui/TextField";
import { ToggleSwitch } from "../ui/ToggleSwitch";
import { getSetting, toNumber } from "../../utils/settings";
import { SettingsCard } from "./SettingsCard";

function toForm(settings) {
    return {
        minLength: String(
            getSetting(settings, "security.password_min_length", 8),
        ),
        requireUppercase: Boolean(
            getSetting(settings, "security.password_require_uppercase", true),
        ),
        requireNumber: Boolean(
            getSetting(settings, "security.password_require_number", true),
        ),
        requireSymbol: Boolean(
            getSetting(settings, "security.password_require_symbol", false),
        ),
        resetExpiryMinutes: String(
            getSetting(settings, "security.password_reset_expiry_minutes", 30),
        ),
    };
}

function PolicyToggle({ id, label, description, checked, onChange, disabled }) {
    return (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-line-soft bg-surface-subtle px-3.5 py-3">
            <div className="min-w-0">
                <p className="m-0 text-[13px] font-semibold text-ink">{label}</p>
                <p className="m-0 mt-0.5 text-[12px] leading-[18px] text-ink-muted">
                    {description}
                </p>
            </div>
            <ToggleSwitch
                id={id}
                label={label}
                checked={checked}
                onChange={onChange}
                disabled={disabled}
            />
        </div>
    );
}

// Password policy controls backed by the "security" settings group.
export function PasswordPolicyCard({ settings, loading, onSave, canUpdate }) {
    const [form, setForm] = useState(() => toForm(settings));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setNotice("");
    };

    const summary = [
        `at least ${form.minLength || 0} characters`,
        form.requireUppercase ? "one uppercase letter" : null,
        form.requireNumber ? "one number" : null,
        form.requireSymbol ? "one symbol" : null,
    ].filter(Boolean);

    const handleSave = async () => {
        const minLength = toNumber(form.minLength);
        const resetExpiryMinutes = toNumber(form.resetExpiryMinutes);

        if (minLength < 6 || minLength > 72) {
            setError("Minimum password length must be between 6 and 72.");
            return;
        }
        if (resetExpiryMinutes < 5 || resetExpiryMinutes > 1440) {
            setError("Reset link expiry must be between 5 and 1,440 minutes.");
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            await onSave({
                "security.password_min_length": minLength,
                "security.password_require_uppercase": form.requireUppercase,
                "security.password_require_number": form.requireNumber,
                "security.password_require_symbol": form.requireSymbol,
                "security.password_reset_expiry_minutes": resetExpiryMinutes,
            });
            setNotice("Password policy saved.");
        } catch (requestError) {
            setError(requestError.message || "Unable to save the password policy.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <SettingsCard
            title="Password policy"
            description="Rules every new password must satisfy across the workspace."
            actions={
                <Button
                    size="sm"
                    onClick={handleSave}
                    loading={saving}
                    disabled={loading || !canUpdate}
                >
                    <Save className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Save policy
                </Button>
            }
        >
            <div className="flex flex-col gap-4">
                {error && <Alert type="error">{error}</Alert>}
                {notice && <Alert type="success">{notice}</Alert>}

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="password-min-length"
                        label="Minimum length"
                        type="number"
                        min="6"
                        max="72"
                        value={form.minLength}
                        onChange={(event) => update("minLength", event.target.value)}
                        hint="Between 6 and 72 characters."
                        disabled={loading || !canUpdate}
                    />
                    <TextField
                        id="password-reset-expiry"
                        label="Reset link expiry"
                        type="number"
                        min="5"
                        max="1440"
                        value={form.resetExpiryMinutes}
                        onChange={(event) =>
                            update("resetExpiryMinutes", event.target.value)
                        }
                        hint="Minutes before a reset link expires."
                        disabled={loading || !canUpdate}
                    />
                </div>

                <div className="grid gap-2">
                    <PolicyToggle
                        id="password-require-uppercase"
                        label="Require an uppercase letter"
                        description="At least one A-Z character in every password."
                        checked={form.requireUppercase}
                        onChange={(value) => update("requireUppercase", value)}
                        disabled={loading || !canUpdate}
                    />
                    <PolicyToggle
                        id="password-require-number"
                        label="Require a number"
                        description="At least one digit (0-9) in every password."
                        checked={form.requireNumber}
                        onChange={(value) => update("requireNumber", value)}
                        disabled={loading || !canUpdate}
                    />
                    <PolicyToggle
                        id="password-require-symbol"
                        label="Require a symbol"
                        description="At least one non-alphanumeric character."
                        checked={form.requireSymbol}
                        onChange={(value) => update("requireSymbol", value)}
                        disabled={loading || !canUpdate}
                    />
                </div>

                <div className="rounded-lg bg-primary-soft px-3.5 py-2.5">
                    <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-primary uppercase">
                        New passwords will need
                    </p>
                    <p className="m-0 mt-1 text-[12px] leading-[18px] text-ink-soft">
                        {summary.join(" · ")}
                    </p>
                </div>
            </div>
        </SettingsCard>
    );
}
