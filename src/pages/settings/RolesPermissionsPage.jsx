import { ArrowLeft, ChevronRight, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSearchParams } from "react-router-dom";
import { rolesApi } from "../../api/rolesApi";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { LoadingBlock } from "../../components/ui/LoadingBlock";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchInput } from "../../components/ui/SearchInput";
import { StatusBadge } from "../../components/ui/StatusBadge";
import {
    RoleEditor,
    RoleFormModal,
    SettingsCard,
} from "../../components/settings";
import { usePermissions } from "../../hooks/usePermissions";
import { cn } from "../../utils/cn";

// Full roles and permissions workspace at /settings/roles. 
export function RolesPermissionsPage() {
    const { can } = usePermissions();
    const canCreate = can("roles.create");
    const canUpdate = can("roles.update");
    const canDelete = can("roles.delete");

    const [searchParams, setSearchParams] = useSearchParams();
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const [pendingDeleteRole, setPendingDeleteRole] = useState(null);
    const [deletingRole, setDeletingRole] = useState(false);
    const [createOpen, setCreateOpen] = useState(
        searchParams.get("new") === "1",
    );

    useEffect(() => {
        let active = true;
        rolesApi.listRoles({ limit: 100 })
            .then(({ items }) => {
                if (!active) return;
                setRoles(items);
                setError("");
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message || "Unable to load roles.");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [refreshKey]);

    const refreshRoles = () => setRefreshKey((current) => current + 1);

    const roleParam = Number(searchParams.get("role")) || null;
    const selectedRole = useMemo(
        () => roles.find((role) => role.id === roleParam) ?? roles[0] ?? null,
        [roles, roleParam],
    );

    useEffect(() => {
        if (roles.length === 0) return;
        if (!roleParam || !roles.some((role) => role.id === roleParam)) {
            setSearchParams({ role: String(roles[0].id) }, { replace: true });
        }
    }, [roles, roleParam, setSearchParams]);

    const filteredRoles = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return roles;
        return roles.filter((role) =>
            [role.name, role.slug, role.description]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(term),
        );
    }, [roles, search]);

    const handleSelect = (role) => {
        setSearchParams({ role: String(role.id) });
    };

    const handleCreated = (role) => {
        // Add the new role immediately so the selection effect does not fall back to the first role while the refreshed list is still loading.
        setRoles((current) => [role, ...current.filter((item) => item.id !== role.id)]);
        refreshRoles();
        setSearchParams({ role: String(role.id) }, { replace: true });
        toast.success(`Role “${role.name}” created. Choose its permissions below.`);
    };

    const handleRoleChanged = () => {
        refreshRoles();
    };

    const handleDeleted = (role) => {
        const remaining = roles.filter((item) => item.id !== role.id);
        refreshRoles();
        setSearchParams(
            remaining[0] ? { role: String(remaining[0].id) } : {},
            { replace: true },
        );
        toast.success(`Role “${role.name}” deleted.`);
    };

    const handleConfirmDeleteRole = async () => {
        const role = pendingDeleteRole;
        if (!role || deletingRole) return;
        setDeletingRole(true);
        try {
            await rolesApi.deleteRole(role.id);
            setPendingDeleteRole(null);
            handleDeleted(role);
        } catch (requestError) {
            setPendingDeleteRole(null);
            toast.error(requestError.message || "Unable to delete this role.");
        } finally {
            setDeletingRole(false);
        }
    };

    const closeCreate = () => {
        setCreateOpen(false);
        setSearchParams(
            selectedRole ? { role: String(selectedRole.id) } : {},
            { replace: true },
        );
    };

    return (
        <div>
            <PageHeader
                eyebrow="System"
                title="Roles & permissions"
                description="Define access profiles and control exactly what each role can see and do."
                actions={
                    <>
                        <Button to="/settings" variant="secondary" size="sm">
                            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                            Back to settings
                        </Button>
                        {canCreate && (
                            <Button size="sm" onClick={() => setCreateOpen(true)}>
                                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                                New role
                            </Button>
                        )}
                    </>
                }
            />

            {error && (
                <div className="mb-4">
                    <Alert type="error">{error}</Alert>
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
                <SettingsCard
                    title="Roles"
                    description={`${roles.length} access profile${roles.length === 1 ? "" : "s"}`}
                    bodyClassName="p-0"
                    className="xl:sticky xl:top-[88px] xl:self-start"
                >
                    <div className="border-b border-line-soft px-3 py-3">
                        <SearchInput
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search roles"
                            label="Search roles"
                        />
                    </div>

                    {loading ? (
                        <LoadingBlock label="Loading roles…" />
                    ) : filteredRoles.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                            <ShieldCheck
                                className="mx-auto h-5 w-5 text-ink-muted"
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                            <p className="m-0 mt-2 text-[13px] font-semibold text-ink">
                                {roles.length === 0 ? "No roles yet" : "No roles match the search"}
                            </p>
                            <p className="m-0 mt-1 text-[13px] text-ink-muted">
                                {roles.length === 0
                                    ? "Create the first role to get started."
                                    : "Try a different role name or slug."}
                            </p>
                        </div>
                    ) : (
                        <ul className="m-0 list-none p-0">
                            {filteredRoles.map((role) => {
                                const isSelected = selectedRole?.id === role.id;
                                const showDeleteIcon = canDelete && !role.isSystem;
                                const assignedUsers = role.usersCount ?? 0;
                                return (
                                    <li key={role.id} className="relative">
                                        <button
                                            type="button"
                                            onClick={() => handleSelect(role)}
                                            className={cn(
                                                "group flex w-full items-center gap-2.5 border-l-2 px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
                                                showDeleteIcon && "pr-12",
                                                isSelected
                                                    ? "border-primary bg-primary-soft/60"
                                                    : "border-transparent hover:bg-surface-subtle",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors",
                                                    isSelected
                                                        ? "bg-primary text-white"
                                                        : "bg-surface-subtle text-ink-muted group-hover:text-primary",
                                                )}
                                                aria-hidden="true"
                                            >
                                                <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-[13px] font-semibold text-ink">
                                                        {role.name}
                                                    </span>
                                                    {role.isSystem && (
                                                        <StatusBadge tone="neutral">System</StatusBadge>
                                                    )}
                                                    {!role.isActive && (
                                                        <StatusBadge tone="danger">Disabled</StatusBadge>
                                                    )}
                                                </div>
                                                <p
                                                    className="m-0 mt-0.5 text-[12px] leading-4 text-ink-muted"
                                                    title={role.description || undefined}
                                                >
                                                    {role.usersCount ?? 0} user
                                                    {(role.usersCount ?? 0) === 1 ? "" : "s"} ·{" "}
                                                    {role.permissionsCount ?? 0} permissions
                                                </p>
                                            </div>

                                            <ChevronRight
                                                className={cn(
                                                    "mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5",
                                                    isSelected ? "text-primary" : "text-ink-muted",
                                                )}
                                                strokeWidth={2}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {showDeleteIcon && (
                                            <button
                                                type="button"
                                                aria-label={`Delete role ${role.name}`}
                                                title={
                                                    assignedUsers > 0
                                                        ? `Reassign ${assignedUsers} user${assignedUsers === 1 ? "" : "s"} first`
                                                        : `Delete role ${role.name}`
                                                }
                                                disabled={assignedUsers > 0}
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    setPendingDeleteRole(role);
                                                }}
                                                className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-muted"
                                            >
                                                <Trash2 className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </SettingsCard>

                {selectedRole ? (
                    <RoleEditor
                        key={selectedRole.id}
                        role={selectedRole}
                        canUpdate={canUpdate}
                        canDelete={canDelete}
                        onRoleChanged={handleRoleChanged}
                        onRoleDeleted={handleDeleted}
                    />
                ) : (
                    <SettingsCard
                        title="No role selected"
                        description="Create a role to start assigning permissions."
                    >
                        {canCreate ? (
                            <Button size="sm" onClick={() => setCreateOpen(true)}>
                                <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                                New role
                            </Button>
                        ) : (
                            <p className="m-0 text-[13px] text-ink-muted">
                                You do not have permission to create roles.
                            </p>
                        )}
                    </SettingsCard>
                )}
            </div>

            {createOpen && (
                <RoleFormModal
                    open
                    onClose={closeCreate}
                    onCreated={handleCreated}
                />
            )}

            <ConfirmDialog
                open={Boolean(pendingDeleteRole)}
                title="Delete role"
                description="Roles assigned to team members cannot be deleted."
                confirmLabel="Delete role"
                loading={deletingRole}
                onClose={() => setPendingDeleteRole(null)}
                onConfirm={handleConfirmDeleteRole}
            >
                <p className="m-0">
                    Delete{" "}
                    <strong className="text-ink">{pendingDeleteRole?.name}</strong>?
                    This removes the role and its permission assignments. This cannot
                    be undone.
                </p>
            </ConfirmDialog>
        </div>
    );
}
