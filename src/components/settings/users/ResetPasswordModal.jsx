import { useState } from "react";
import { resetUserPassword } from "../../../api/usersApi";
import { usePasswordPolicy } from "../../../hooks/usePasswordPolicy";
import { isPasswordValid } from "../../../utils/passwordPolicy";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { PasswordField } from "../../ui/PasswordField";
import { PasswordRequirements } from "../../ui/PasswordRequirements";

export function ResetPasswordModal({ open, user, onClose, onSaved }) {
    const policy = usePasswordPolicy();
    const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!isPasswordValid(form.newPassword, policy)) {
            setError("The new password does not meet the password policy.");
            return;
        }
        if (form.newPassword !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSaving(true);
        setError("");
        try {
            await resetUserPassword(user.id, {
                newPassword: form.newPassword,
                confirmPassword: form.confirmPassword,
            });
            onSaved?.(`Password updated for ${user.name}.`);
            onClose();
        } catch (requestError) {
            setError(requestError.message || "Unable to reset this password.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Reset password"
            description={
                user ? `Set a new password for ${user.name}.` : "Set a new password."
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="reset-password-form" loading={saving}>
                        Update password
                    </Button>
                </>
            }
        >
            <form
                id="reset-password-form"
                className="flex flex-col gap-4"
                onSubmit={handleSubmit}
            >
                {error && <Alert type="error">{error}</Alert>}

                <PasswordField
                    id="reset-new-password"
                    label="New password"
                    value={form.newPassword}
                    onChange={(event) => update("newPassword", event.target.value)}
                    autoComplete="new-password"
                    placeholder="Enter the new password"
                    autoFocus
                />
                <PasswordField
                    id="reset-confirm-password"
                    label="Confirm new password"
                    value={form.confirmPassword}
                    onChange={(event) => update("confirmPassword", event.target.value)}
                    autoComplete="new-password"
                    placeholder="Repeat the new password"
                />
                <PasswordRequirements password={form.newPassword} policy={policy} />
                <p className="m-0 text-[13px] leading-4 text-ink-muted">
                    Existing sessions for this account will be signed out.
                </p>
            </form>
        </Modal>
    );
}