import { useMemo, useState } from "react";
import { usersApi } from "../../../api/usersApi";
import { usePasswordPolicy } from "../../../hooks/usePasswordPolicy";
import { isPasswordValid } from "../../../utils/passwordPolicy";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { PasswordField } from "../../ui/PasswordField";
import { PasswordRequirements } from "../../ui/PasswordRequirements";
import { SelectField } from "../shared/SelectField";
import { TextField } from "../../ui/TextField";

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
    { value: "BLOCKED", label: "Blocked" },
];

const EMPTY_FORM = {
    name: "",
    email: "",
    phone: "",
    roleId: "",
    status: "ACTIVE",
    password: "",
    confirmPassword: "",
};

function toForm(user) {
    if (!user) return EMPTY_FORM;
    return {
        ...EMPTY_FORM,
        name: user.name ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        roleId: String(user.role?.id ?? ""),
        status: user.status ?? "ACTIVE",
    };
}

/**
 * Invite / edit a team member. Creating a user requires a password that
 * satisfies the backend password policy; editing does not touch passwords.
 */
export function UserFormModal({
    open,
    mode = "create",
    user,
    roles,
    currentUser,
    onClose,
    onSaved,
}) {
    const isEdit = mode === "edit";
    const policy = usePasswordPolicy();
    const [form, setForm] = useState(() => toForm(isEdit ? user : null));
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const isSelf = Boolean(
        isEdit && user && currentUser && user.id === currentUser.id,
    );

    const roleOptions = useMemo(() => {
        const assignable = (roles ?? []).filter((role) => {
            if (role.slug === "super_admin" && !currentUser?.isSuperAdmin) return false;
            return role.isActive || String(role.id) === form.roleId;
        });

        return assignable.map((role) => ({ value: String(role.id), label: role.name }));
    }, [roles, currentUser, form.roleId]);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const validate = () => {
        if (!form.name.trim() || form.name.trim().length < 2) {
            return "Enter the team member's full name.";
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            return "Enter a valid email address.";
        }
        if (!form.roleId) return "Choose a role for this team member.";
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
                const payload = {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim() || null,
                };
                if (!isSelf) {
                    payload.roleId = Number(form.roleId);
                    payload.status = form.status;
                }
                const updated = await usersApi.updateUser(user.id, payload);
                onSaved?.(updated, "User updated.");
            } else {
                const created = await usersApi.createUser({
                    name: form.name.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim() || undefined,
                    password: form.password,
                    roleId: Number(form.roleId),
                });
                onSaved?.(created, "User invited. Share the password securely.");
            }
            onClose();
        } catch (requestError) {
            setError(requestError.message || "Unable to save this user.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={isEdit ? "Edit team member" : "Invite team member"}
            description={
                isEdit
                    ? "Update the profile, role or account status."
                    : "Create an account and assign the right role."
            }
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="user-form" loading={saving}>
                        {isEdit ? "Save changes" : "Send invite"}
                    </Button>
                </>
            }
        >
            <form id="user-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
                {error && <Alert type="error">{error}</Alert>}

                <TextField
                    id="user-name"
                    label="Full name"
                    placeholder="e.g. Nurul Aisyah"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    autoFocus
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        id="user-email"
                        label="Email"
                        type="email"
                        placeholder="name@vmg.com"
                        value={form.email}
                        onChange={(event) => update("email", event.target.value)}
                    />
                    <TextField
                        id="user-phone"
                        label="Phone"
                        type="tel"
                        placeholder="+60 12-345 6789"
                        value={form.phone}
                        onChange={(event) => update("phone", event.target.value)}
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                        id="user-role"
                        label="Role"
                        value={form.roleId}
                        onChange={(event) => update("roleId", event.target.value)}
                        options={[
                            { value: "", label: "Select a role" },
                            ...roleOptions,
                        ]}
                        disabled={isSelf}
                        hint={
                            isSelf ? "You cannot change your own role." : undefined
                        }
                    />

                    {isEdit ? (
                        <SelectField
                            id="user-status"
                            label="Account status"
                            value={form.status}
                            onChange={(event) => update("status", event.target.value)}
                            options={STATUS_OPTIONS}
                            disabled={isSelf}
                            hint={
                                isSelf ? "You cannot change your own status." : undefined
                            }
                        />
                    ) : (
                        <div className="flex flex-col justify-end pb-1">
                            <p className="m-0 text-[13px] leading-[18px] text-ink-muted">
                                The account starts as <strong className="text-ink-soft">Active</strong>.
                                You can change this later.
                            </p>
                        </div>
                    )}
                </div>

                {!isEdit && (
                    <div className="flex flex-col gap-3 rounded-lg border border-line-soft bg-surface-subtle p-3.5">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <PasswordField
                                id="user-password"
                                label="Temporary password"
                                value={form.password}
                                onChange={(event) => update("password", event.target.value)}
                                autoComplete="new-password"
                                placeholder="Create a password"
                            />
                            <PasswordField
                                id="user-password-confirm"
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
                            Share this password with the team member through a secure channel.
                            They can change it from Account security after signing in.
                        </p>
                    </div>
                )}
            </form>
        </Modal>
    );
}
