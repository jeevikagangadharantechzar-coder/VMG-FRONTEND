import { useEffect, useState } from "react";
import { driversApi } from "../../api/driversApi";
import { usePasswordPolicy } from "../../hooks/usePasswordPolicy";
import {
    DRIVER_STATUS_OPTIONS,
    isValidDriverPhone,
} from "../../utils/drivers";
import { isPasswordValid } from "../../utils/passwordPolicy";
import { isValidEmail } from "../../utils/validators";
import { SelectField } from "../settings/shared/SelectField";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { LoadingBlock } from "../ui/LoadingBlock";
import { Modal } from "../ui/Modal";
import { PasswordField } from "../ui/PasswordField";
import { PasswordRequirements } from "../ui/PasswordRequirements";
import { TextField } from "../ui/TextField";

const EMPTY_FORM = {
    name: "",
    email: "",
    phone: "",
    status: "ACTIVE",
    password: "",
    confirmPassword: "",
};

function toForm(driver) {
    if (!driver) return EMPTY_FORM;
    return {
        ...EMPTY_FORM,
        name: driver.name ?? "",
        email: driver.email ?? "",
        phone: driver.phone ?? "",
        status: driver.status ?? "ACTIVE",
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
 * Create / edit a driver (POST /users with the driver role, PUT /users/:id).
 * The role is fixed to Driver here — role changes live in Settings > Users.
 * Editing reloads the record via GET /users/:id so the form never saves
 * over stale row data.
 */
export function DriverFormModal({ open, mode = "create", driver, onClose, onSaved }) {
    const isEdit = mode === "edit";
    const policy = usePasswordPolicy();
    const [form, setForm] = useState(() => toForm(isEdit ? driver : null));
    const [loadingDriver, setLoadingDriver] = useState(isEdit);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isEdit || !driver?.id) return undefined;
        let cancelled = false;
        // loadingDriver starts true on mount (edit mode) — no sync setState.
        driversApi.getDriver(driver.id)
            .then((fresh) => {
                if (!cancelled && fresh) setForm(toForm(fresh));
            })
            .catch((loadError) => {
                if (!cancelled) {
                    setError(
                        errorMessage(loadError, "Could not load this driver."),
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingDriver(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isEdit, driver?.id]);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const validate = () => {
        if (!form.name.trim() || form.name.trim().length < 2) {
            return "Enter the driver's full name.";
        }
        if (!isValidEmail(form.email)) {
            return "Enter a valid email address.";
        }
        if (!isValidDriverPhone(form.phone)) {
            return "Enter a valid phone number, or leave it blank.";
        }
        if (!isEdit) {
            if (!isPasswordValid(form.password, policy)) {
                return "The password does not meet the password policy.";
            }
            if (form.password !== form.confirmPassword) {
                return "Passwords do not match.";
            }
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

        try {
            if (isEdit) {
                const updated = await driversApi.updateDriver(driver.id, {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim() || null,
                    status: form.status,
                });
                onSaved?.(updated, `${updated?.name ?? form.name.trim()} updated.`);
            } else {
                const created = await driversApi.createDriver({
                    name: form.name.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim() || undefined,
                    password: form.password,
                });
                onSaved?.(
                    created,
                    `${created?.name ?? form.name.trim()} added as a driver. Share the password securely.`,
                );
            }
            onClose();
        } catch (requestError) {
            setError(errorMessage(requestError, "Unable to save this driver."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={isEdit ? "Edit driver" : "Add driver"}
            description={
                isEdit
                    ? "Update the driver's profile or account status."
                    : "Create a driver account under the Driver role."
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form="driver-form"
                        loading={saving}
                        disabled={loadingDriver}
                    >
                        {isEdit ? "Save changes" : "Add driver"}
                    </Button>
                </>
            }
        >
            {loadingDriver ? (
                <LoadingBlock label="Loading driver…" />
            ) : (
                <form
                    id="driver-form"
                    className="flex flex-col gap-4"
                    onSubmit={handleSubmit}
                >
                    {error && <Alert type="error">{error}</Alert>}

                    <TextField
                        id="driver-name"
                        label="Full name"
                        placeholder="e.g. Ahmad Rizal"
                        value={form.name}
                        onChange={(event) => update("name", event.target.value)}
                        autoFocus
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                        <TextField
                            id="driver-email"
                            label="Email"
                            type="email"
                            placeholder="driver@vmg.com"
                            value={form.email}
                            onChange={(event) => update("email", event.target.value)}
                        />
                        <TextField
                            id="driver-phone"
                            label="Phone (optional)"
                            type="tel"
                            placeholder="+60 12-345 6789"
                            value={form.phone}
                            onChange={(event) => update("phone", event.target.value)}
                        />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                                Role
                            </span>
                            <p className="m-0 flex h-10 items-center rounded-control border border-line-soft bg-surface-muted px-3 text-[13px] font-medium text-ink-soft">
                                Driver
                            </p>
                        </div>

                        {isEdit ? (
                            <SelectField
                                id="driver-status"
                                label="Account status"
                                value={form.status}
                                onChange={(event) => update("status", event.target.value)}
                                options={DRIVER_STATUS_OPTIONS}
                            />
                        ) : (
                            <div className="flex flex-col justify-end pb-1">
                                <p className="m-0 text-[13px] leading-[18px] text-ink-muted">
                                    The account starts as{" "}
                                    <strong className="text-ink-soft">Active</strong>.
                                    You can change this later.
                                </p>
                            </div>
                        )}
                    </div>

                    {!isEdit && (
                        <div className="flex flex-col gap-3 rounded-lg border border-line-soft bg-surface-subtle p-3.5">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <PasswordField
                                    id="driver-password"
                                    label="Temporary password"
                                    value={form.password}
                                    onChange={(event) =>
                                        update("password", event.target.value)
                                    }
                                    autoComplete="new-password"
                                    placeholder="Create a password"
                                />
                                <PasswordField
                                    id="driver-password-confirm"
                                    label="Confirm password"
                                    value={form.confirmPassword}
                                    onChange={(event) =>
                                        update("confirmPassword", event.target.value)
                                    }
                                    autoComplete="new-password"
                                    placeholder="Repeat the password"
                                />
                            </div>
                            <PasswordRequirements password={form.password} policy={policy} />
                            <p className="m-0 text-[13px] leading-4 text-ink-muted">
                                Share this password with the driver through a secure
                                channel. They can change it after signing in to the
                                driver app.
                            </p>
                        </div>
                    )}
                </form>
            )}
        </Modal>
    );
}
