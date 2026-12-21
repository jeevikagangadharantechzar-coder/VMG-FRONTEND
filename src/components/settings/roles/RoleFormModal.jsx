import { useState } from "react";
import { rolesApi } from "../../../api/rolesApi";
import { toSlug } from "../../../utils/permissions";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { TextField } from "../../ui/TextField";
import { ToggleSwitch } from "../../ui/ToggleSwitch";

const EMPTY_FORM = { name: "", description: "", isActive: true };

export function RoleFormModal({ open, onClose, onCreated }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
    };

    const slug = toSlug(form.name) || "role_name";

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (form.name.trim().length < 2) {
            setError("Role name must be at least 2 characters.");
            return;
        }

        setSaving(true);
        setError("");
        try {
            const role = await rolesApi.createRole({
                name: form.name.trim(),
                description: form.description.trim() || undefined,
                isActive: form.isActive,
                permissions: [],
            });
            onClose();
            onCreated?.(role);
        } catch (requestError) {
            setError(requestError.message || "Unable to create this role.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="New role"
            description="Create an access profile, then choose its permissions."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" form="role-form" loading={saving}>
                        Create role
                    </Button>
                </>
            }
        >
            <form id="role-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
                {error && <Alert type="error">{error}</Alert>}

                <TextField
                    id="role-name"
                    label="Role name"
                    placeholder="e.g. Warehouse supervisor"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    hint={`Slug: ${slug}`}
                    autoFocus
                />

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="role-description"
                        className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                    >
                        Description
                    </label>
                    <textarea
                        id="role-description"
                        rows={3}
                        value={form.description}
                        onChange={(event) => update("description", event.target.value)}
                        placeholder="What is this role responsible for?"
                        className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                    />
                    <p className="m-0 text-[13px] leading-4 text-ink-muted">
                        Shown on the role card so admins know when to assign it.
                    </p>
                </div>

                <div className="flex items-start justify-between gap-4 rounded-lg border border-line-soft bg-surface-subtle px-3.5 py-3">
                    <div className="min-w-0">
                        <p className="m-0 text-[13px] font-semibold text-ink">
                            Role is active
                        </p>
                        <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-ink-muted">
                            Inactive roles cannot be assigned to new team members.
                        </p>
                    </div>
                    <ToggleSwitch
                        id="role-active"
                        label="Role is active"
                        checked={form.isActive}
                        onChange={(value) => update("isActive", value)}
                    />
                </div>
            </form>
        </Modal>
    );
}