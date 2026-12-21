import { Save, ShieldCheck, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { rolesApi } from "../../../api/rolesApi";
import { permissionsApi } from "../../../api/permissionsApi";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { LoadingBlock } from "../../ui/LoadingBlock";
import { StatusBadge } from "../../ui/StatusBadge";
import { TextField } from "../../ui/TextField";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { PermissionMatrix } from "./PermissionMatrix";
import { cn } from "../../../utils/cn";
import { SettingsCard } from "../cards/SettingsCard";

export function RoleEditor({
    role,
    canUpdate,
    canDelete,
    onRoleChanged,
    onRoleDeleted,
}) {
    const [detail, setDetail] = useState(null);
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [groupsError, setGroupsError] = useState("");

    const [form, setForm] = useState({
        name: role.name ?? "",
        description: "",
        isActive: true,
    });
    const [selectedKeys, setSelectedKeys] = useState(() => new Set());
    const [savingDetails, setSavingDetails] = useState(false);
    const [savingPermissions, setSavingPermissions] = useState(false);
    const [actionError, setActionError] = useState("");
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const syncFromDetail = useCallback((roleDetail) => {
        setDetail(roleDetail);
        setForm({
            name: roleDetail.name ?? "",
            description: roleDetail.description ?? "",
            isActive: Boolean(roleDetail.isActive),
        });
        setSelectedKeys(
            new Set((roleDetail.permissions ?? []).map((permission) => permission.key)),
        );
    }, []);

    useEffect(() => {
        let active = true;

        const run = async () => {
            setLoading(true);
            setLoadError("");
            setGroupsError("");
            setActionError("");
                try {
                const roleDetail = await rolesApi.getRole(role.id);
                if (!active) return;
                syncFromDetail(roleDetail);

                try {
                    const permissionGroups = await permissionsApi.listPermissions({ grouped: true });
                    if (active) setGroups(permissionGroups);
                } catch (requestError) {
                    if (active) {
                        setGroupsError(
                            requestError.message || "Unable to load the permission catalog.",
                        );
                    }
                }
            } catch (requestError) {
                if (active) {
                    setLoadError(requestError.message || "Unable to load this role.");
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        run();
        return () => {
            active = false;
        };
    }, [role.id, syncFromDetail]);

    const isSuperAdmin = detail?.slug === "super_admin";
    const isSystem = Boolean(detail?.isSystem ?? role.isSystem);

    const baseline = useMemo(
        () =>
            detail
                ? {
                    name: detail.name,
                    description: detail.description ?? "",
                    isActive: Boolean(detail.isActive),
                }
                : null,
        [detail],
    );

    const detailsDirty = Boolean(
        baseline &&
        (form.name !== baseline.name ||
            form.description !== baseline.description ||
            form.isActive !== baseline.isActive),
    );

    const baselineKeys = useMemo(
        () => new Set((detail?.permissions ?? []).map((permission) => permission.key)),
        [detail],
    );

    const permissionsDirty = Boolean(
        detail &&
        (selectedKeys.size !== baselineKeys.size ||
            [...selectedKeys].some((key) => !baselineKeys.has(key))),
    );

    const update = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setActionError("");
    };

    const toggleKey = (key) => {
        setSelectedKeys((current) => {
            const next = new Set(current);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
        setActionError("");
    };

    const toggleModule = (group, select) => {
        setSelectedKeys((current) => {
            const next = new Set(current);
            group.permissions.forEach((permission) => {
                if (select) next.add(permission.key);
                else next.delete(permission.key);
            });
            return next;
        });
        setActionError("");
    };

    const selectAll = () => {
        setSelectedKeys(
            new Set(
                groups.flatMap((group) =>
                    group.permissions.map((permission) => permission.key),
                ),
            ),
        );
        setActionError("");
    };

    const clearAll = () => {
        setSelectedKeys(new Set());
        setActionError("");
    };

    const saveDetails = async () => {
        if (form.name.trim().length < 2) {
            setActionError("Role name must be at least 2 characters.");
            return;
        }

        setSavingDetails(true);
        setActionError("");
        try {
            const updated = await rolesApi.updateRole(role.id, {
                name: form.name.trim(),
                description: form.description.trim() || null,
                isActive: isSuperAdmin ? true : form.isActive,
            });
            syncFromDetail(updated);
            onRoleChanged?.(updated);
            toast.success("Role details saved.");
        } catch (requestError) {
            setActionError(requestError.message || "Unable to save this role.");
        } finally {
            setSavingDetails(false);
        }
    };

    const savePermissions = async () => {
        setSavingPermissions(true);
        setActionError("");
        try {
            const updated = await rolesApi.setRolePermissions(role.id, [...selectedKeys]);
            syncFromDetail(updated);
            onRoleChanged?.(updated);
            toast.success("Role permissions saved.");
        } catch (requestError) {
            setActionError(
                requestError.message || "Unable to save these permissions.",
            );
        } finally {
            setSavingPermissions(false);
        }
    };

    const handleDelete = async () => {
        setDeleting(true);
        setActionError("");
        try {
            await rolesApi.deleteRole(role.id);
            setDeleteOpen(false);
            onRoleDeleted?.(role);
        } catch (requestError) {
            setDeleteOpen(false);
            setActionError(requestError.message || "Unable to delete this role.");
        } finally {
            setDeleting(false);
        }
    };

    const displayName = detail?.name ?? role.name;
    const usersCount = detail?.usersCount ?? role.usersCount ?? 0;
    const permissionsCount =
        detail?.permissionsCount ?? role.permissionsCount ?? 0;

    return (
        <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-white shadow-sm"
                    aria-hidden="true"
                >
                    <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="m-0 text-[20px] leading-7 font-bold tracking-[-0.02em] text-ink">
                            {displayName}
                        </h2>
                        {isSystem && <StatusBadge tone="neutral">System role</StatusBadge>}
                        {detail && !detail.isActive && (
                            <StatusBadge tone="danger">Disabled</StatusBadge>
                        )}
                    </div>
                    <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                        Slug <code className="text-ink-soft">{detail?.slug ?? role.slug}</code>{" "}
                        · {usersCount} team member{usersCount === 1 ? "" : "s"} ·{" "}
                        {permissionsCount} permission{permissionsCount === 1 ? "" : "s"}
                    </p>
                </div>
            </div>

            {actionError && (
                <div>
                    <Alert type="error">{actionError}</Alert>
                </div>
            )}

            {loadError ? (
                <SettingsCard title="Role details">
                    <Alert type="error">{loadError}</Alert>
                </SettingsCard>
            ) : (
                <>
                    <SettingsCard
                        title="Role details"
                        description="Name, description and whether this role can be assigned."
                    >
                        {loading ? (
                            <LoadingBlock label="Loading role…" />
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                                    <div className="min-w-[200px] flex-1">
                                        <TextField
                                            id="role-detail-name"
                                            label="Role name"
                                            value={form.name}
                                            onChange={(event) => update("name", event.target.value)}
                                            disabled={!canUpdate}
                                        />
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <div className="min-w-0">
                                            <p className="m-0 text-[13px] leading-[18px] font-semibold text-ink">
                                                Active
                                            </p>
                                            <p className="m-0 text-[11.5px] leading-4 text-ink-muted">
                                                {isSuperAdmin
                                                    ? "Super Admin cannot be disabled."
                                                    : "Inactive roles cannot be assigned."}
                                            </p>
                                        </div>
                                        <ToggleSwitch
                                            id="role-detail-active"
                                            label="Role is active"
                                            checked={form.isActive}
                                            onChange={(value) => update("isActive", value)}
                                            disabled={loading || !canUpdate || isSuperAdmin}
                                        />
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-col gap-1.5">
                                    <label
                                        htmlFor="role-detail-description"
                                        className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                                    >
                                        Description
                                    </label>
                                    <textarea
                                        id="role-detail-description"
                                        rows={2}
                                        value={form.description}
                                        onChange={(event) =>
                                            update("description", event.target.value)
                                        }
                                        placeholder="What is this role responsible for?"
                                        disabled={!canUpdate}
                                        className="w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-[13px] leading-5 text-ink placeholder:text-ink-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted"
                                    />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                                    <div>
                                        {canDelete && !isSystem ? (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => setDeleteOpen(true)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                                                Delete role
                                            </Button>
                                        ) : isSystem ? (
                                            <p className="m-0 text-[13px] text-ink-muted">
                                                System roles cannot be deleted.
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {detailsDirty && (
                                            <span className="text-[13px] font-semibold text-warning">
                                                Unsaved changes
                                            </span>
                                        )}
                                        <Button
                                            size="sm"
                                            onClick={saveDetails}
                                            loading={savingDetails}
                                            disabled={!canUpdate || !detailsDirty}
                                        >
                                            <Save className="h-3.5 w-3.5" strokeWidth={2.2} />
                                            Save details
                                        </Button>
                                    </div>
                                </div>
                            </>
                        )}
                    </SettingsCard>

                    <SettingsCard
                        title="Permissions"
                        description="Choose what this role can view and change."
                        bodyClassName="p-0"
                    >
                        {loading ? (
                            <LoadingBlock label="Loading permissions…" />
                        ) : isSuperAdmin ? (
                            <div className="px-5 py-4">
                                <div className="flex items-start gap-3 rounded-lg border border-info-border bg-info-soft px-3.5 py-3">
                                    <ShieldCheck
                                        className="mt-0.5 h-4 w-4 shrink-0 text-info"
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0">
                                        <p className="m-0 text-[13px] font-semibold text-info">
                                            Full access by design
                                        </p>
                                        <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-info">
                                            Super Admin bypasses permission checks, so every module and
                                            action is always available to this role.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : groupsError ? (
                            <div className="px-5 py-4">
                                <Alert type="error">{groupsError}</Alert>
                            </div>
                        ) : (
                            <>
                                <PermissionMatrix
                                    groups={groups}
                                    selectedKeys={selectedKeys}
                                    onToggle={toggleKey}
                                    onToggleModule={toggleModule}
                                    onSelectAll={selectAll}
                                    onClear={clearAll}
                                    disabled={!canUpdate}
                                />
                                <div
                                    className={cn(
                                        "flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 transition-colors",
                                        permissionsDirty
                                            ? "border-warning-border bg-warning-soft"
                                            : "border-line-soft",
                                    )}
                                >
                                    <p className="m-0 flex items-center gap-2 text-[13px] text-ink-muted">
                                        {permissionsDirty && (
                                            <span
                                                className="h-2 w-2 shrink-0 rounded-full bg-warning"
                                                aria-hidden="true"
                                            />
                                        )}
                                        {permissionsDirty
                                            ? "Permission changes are not saved yet."
                                            : "Permissions are up to date."}
                                    </p>
                                    <Button
                                        size="sm"
                                        onClick={savePermissions}
                                        loading={savingPermissions}
                                        disabled={!canUpdate || !permissionsDirty}
                                    >
                                        <Save className="h-3.5 w-3.5" strokeWidth={2.2} />
                                        Save permissions
                                    </Button>
                                </div>
                            </>
                        )}
                    </SettingsCard>
                </>
            )}

            <ConfirmDialog
                open={deleteOpen}
                title="Delete role"
                description="Roles assigned to team members cannot be deleted."
                confirmLabel="Delete role"
                loading={deleting}
                onClose={() => setDeleteOpen(false)}
                onConfirm={handleDelete}
            >
                <p className="m-0">
                    Delete <strong className="text-ink">{displayName}</strong>? This
                    removes the role and its permission assignments.
                </p>
            </ConfirmDialog>

        </div>
    );
}
