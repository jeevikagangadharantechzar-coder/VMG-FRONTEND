import { UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { deleteUser, listUsers } from "../../api/usersApi";
import { listRoles } from "../../api/rolesApi";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { selectUser } from "../../store/slices/authSlice";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { LoadingBlock } from "../ui/LoadingBlock";
import { Pagination } from "../ui/Pagination";
import { SearchInput } from "../ui/SearchInput";
import { Select } from "../ui/Select";
import { PasswordPolicyCard } from "./PasswordPolicyCard";
import { ResetPasswordModal } from "./ResetPasswordModal";
import { RolesOverviewCard } from "./RolesOverviewCard";
import { SettingsCard } from "./SettingsCard";
import { UserFormModal } from "./UserFormModal";
import { UsersTable } from "./UsersTable";

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
    { value: "all", label: "All" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
    { value: "BLOCKED", label: "Blocked" },
];

export function UsersRolesTab({ settings, settingsLoading, onSaveSettings }) {
    const currentUser = useSelector(selectUser);
    const { can } = usePermissions();
    const canViewUsers = can("users.view");
    const canCreateUser = can("users.create");
    const canUpdateUser = can("users.update");
    const canDeleteUser = can("users.delete");
    const canViewRoles = can("roles.view");
    const canManageRoles = can("roles.create");
    const canUpdateSettings = can("settings.update");

    const [users, setUsers] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [usersError, setUsersError] = useState("");
    const [usersNotice, setUsersNotice] = useState("");

    const [roles, setRoles] = useState([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [rolesError, setRolesError] = useState("");

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);
    const debouncedSearch = useDebouncedValue(search);

    const [userModal, setUserModal] = useState({
        open: false,
        mode: "create",
        user: null,
    });
    const [resetTarget, setResetTarget] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const refresh = () => setRefreshKey((current) => current + 1);

    useEffect(() => {
        if (!canViewRoles) return undefined;

        let active = true;
        listRoles({ limit: 100 })
            .then(({ items }) => {
                if (!active) return;
                setRoles(items);
                setRolesError("");
            })
            .catch((requestError) => {
                if (active) {
                    setRolesError(requestError.message || "Unable to load roles.");
                }
            })
            .finally(() => {
                if (active) setLoadingRoles(false);
            });

        return () => {
            active = false;
        };
    }, [canViewRoles, refreshKey]);

    useEffect(() => {
        if (!canViewUsers) return undefined;

        let active = true;
        listUsers({
            page,
            limit: PAGE_SIZE,
            search: debouncedSearch,
            roleId: roleFilter === "all" ? undefined : roleFilter,
            status: statusFilter === "all" ? undefined : statusFilter,
        })
            .then(({ items, meta: pageMeta }) => {
                if (!active) return;
                setUsers(items);
                setMeta(pageMeta);
                setUsersError("");
                if (
                    pageMeta &&
                    pageMeta.totalPages > 0 &&
                    page > pageMeta.totalPages
                ) {
                    setPage(pageMeta.totalPages);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setUsersError(requestError.message || "Unable to load team members.");
                }
            })
            .finally(() => {
                if (active) setLoadingUsers(false);
            });

        return () => {
            active = false;
        };
    }, [canViewUsers, page, debouncedSearch, roleFilter, statusFilter, refreshKey]);

    const roleOptions = useMemo(
        () => [
            { value: "all", label: "All roles" },
            ...roles.map((role) => ({ value: String(role.id), label: role.name })),
        ],
        [roles],
    );

    const canResetFilters =
        Boolean(search) || roleFilter !== "all" || statusFilter !== "all";

    const handleResetFilters = () => {
        setSearch("");
        setRoleFilter("all");
        setStatusFilter("all");
        setPage(1);
    };

    const handleUserSaved = (_user, message) => {
        setUsersNotice(message);
        refresh();
    };

    const handlePasswordSaved = (message) => {
        setUsersNotice(message);
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        setUsersError("");
        try {
            await deleteUser(deleteTarget.id);
            setUsersNotice(`${deleteTarget.name} was removed from the workspace.`);
            setDeleteTarget(null);
            refresh();
        } catch (requestError) {
            setDeleteTarget(null);
            setUsersError(requestError.message || "Unable to remove this user.");
        } finally {
            setDeleting(false);
        }
    };

    const total = meta?.total ?? users.length;
    const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, total);

    return (
        <div className="flex flex-col gap-4">
            {canViewUsers ? (
                <SettingsCard
                    title="Team members"
                    description="Invite teammates, assign roles and keep accounts secure."
                    actions={
                        canCreateUser ? (
                            <Button
                                size="sm"
                                onClick={() =>
                                    setUserModal({ open: true, mode: "create", user: null })
                                }
                            >
                                <UserPlus className="h-3.5 w-3.5" strokeWidth={2.2} />
                                Invite user
                            </Button>
                        ) : null
                    }
                    bodyClassName="p-0"
                >
                    <div className="flex flex-col gap-2 border-b border-line-soft px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center">
                        <SearchInput
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search name, email or phone"
                            label="Search team members"
                            className="sm:min-w-[230px] sm:flex-1"
                        />
                        <Select
                            id="user-role-filter"
                            label="Role filter"
                            prefix="Role"
                            value={roleFilter}
                            onChange={(event) => {
                                setRoleFilter(event.target.value);
                                setPage(1);
                            }}
                            options={roleOptions}
                            className="sm:w-[185px]"
                        />
                        <Select
                            id="user-status-filter"
                            label="Status filter"
                            prefix="Status"
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter(event.target.value);
                                setPage(1);
                            }}
                            options={STATUS_OPTIONS}
                            className="sm:w-[165px]"
                        />
                        {canResetFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="h-9 shrink-0 px-1 text-[11.5px] font-semibold text-primary hover:underline"
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    {(usersError || usersNotice) && (
                        <div className="px-5 pt-3">
                            {usersError ? (
                                <Alert type="error">{usersError}</Alert>
                            ) : (
                                <Alert type="success">{usersNotice}</Alert>
                            )}
                        </div>
                    )}

                    {loadingUsers ? (
                        <LoadingBlock label="Loading team members…" />
                    ) : (
                        <UsersTable
                            users={users}
                            canUpdate={canUpdateUser}
                            canDelete={canDeleteUser}
                            currentUserId={currentUser?.id}
                            onEdit={(user) =>
                                setUserModal({ open: true, mode: "edit", user })
                            }
                            onResetPassword={(user) => setResetTarget(user)}
                            onDelete={(user) => setDeleteTarget(user)}
                        />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-5 py-3">
                        <p className="m-0 text-[11.5px] text-ink-muted" aria-live="polite">
                            {total === 0
                                ? "No team members"
                                : `Showing ${start}–${end} of ${total} team member${total === 1 ? "" : "s"
                                }`}
                        </p>
                        <Pagination
                            page={Math.min(page, Math.max(meta?.totalPages ?? 1, 1))}
                            totalPages={Math.max(meta?.totalPages ?? 1, 1)}
                            onChange={setPage}
                        />
                    </div>
                </SettingsCard>
            ) : (
                <SettingsCard title="Team members">
                    <Alert type="info">
                        You do not have permission to view team members.
                    </Alert>
                </SettingsCard>
            )}

            <div className="grid gap-4 xl:grid-cols-2">
                <RolesOverviewCard
                    roles={roles}
                    loading={loadingRoles}
                    error={rolesError}
                    canViewRoles={canViewRoles}
                    canManageRoles={canManageRoles}
                />
                <PasswordPolicyCard
                    settings={settings}
                    loading={settingsLoading}
                    onSave={onSaveSettings}
                    canUpdate={canUpdateSettings}
                />
            </div>

            {userModal.open && (
                <UserFormModal
                    open
                    mode={userModal.mode}
                    user={userModal.user}
                    roles={roles}
                    currentUser={currentUser}
                    onClose={() =>
                        setUserModal({ open: false, mode: "create", user: null })
                    }
                    onSaved={handleUserSaved}
                />
            )}

            {resetTarget && (
                <ResetPasswordModal
                    open
                    user={resetTarget}
                    onClose={() => setResetTarget(null)}
                    onSaved={handlePasswordSaved}
                />
            )}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="Remove team member"
                description="This deactivates the account and frees the email address."
                confirmLabel="Remove user"
                loading={deleting}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
            >
                <p className="m-0">
                    Remove <strong className="text-ink">{deleteTarget?.name}</strong> from
                    the workspace? They will lose access immediately.
                </p>
            </ConfirmDialog>
        </div>
    );
}