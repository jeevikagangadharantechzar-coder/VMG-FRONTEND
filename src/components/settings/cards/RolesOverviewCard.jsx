import { ChevronRight, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { LoadingBlock } from "../../ui/LoadingBlock";
import { StatusBadge } from "../../ui/StatusBadge";
import { SettingsCard } from "./SettingsCard";

export function RolesOverviewCard({
    roles,
    loading,
    error,
    canViewRoles,
    canManageRoles,
}) {
    return (
        <SettingsCard
            title="Roles & permissions"
            description="Reusable access profiles assigned to team members."
            actions={
                canViewRoles ? (
                    <>
                        {canManageRoles && (
                            <Button
                                to="/settings/roles?new=1"
                                size="sm"
                                variant="secondary"
                            >
                                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
                                New role
                            </Button>
                        )}
                        <Button to="/settings/roles" size="sm">
                            Manage roles
                            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                        </Button>
                    </>
                ) : null
            }
            bodyClassName="p-0"
        >
            {!canViewRoles ? (
                <div className="px-5 py-4">
                    <Alert type="info">
                        You do not have permission to view roles and permissions.
                    </Alert>
                </div>
            ) : loading ? (
                <LoadingBlock label="Loading rolesâ€¦" />
            ) : error ? (
                <div className="px-5 py-4">
                    <Alert type="error">{error}</Alert>
                </div>
            ) : roles.length === 0 ? (
                <p className="m-0 px-5 py-8 text-center text-[13px] text-ink-muted">
                    No roles yet. Create one from the Roles & permissions screen.
                </p>
            ) : (
                <ul className="m-0 list-none divide-y divide-line-soft p-0">
                    {roles.map((role) => (
                        <li key={role.id}>
                            <Link
                                to={`/settings/roles?role=${role.id}`}
                                className="flex items-center gap-3 px-5 py-3 no-underline transition-colors hover:bg-surface-subtle"
                            >
                                <span
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"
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
                                    <p className="m-0 mt-0.5 truncate text-[13px] text-ink-muted">
                                        {role.description || "No description"}
                                    </p>
                                </div>

                                <div className="shrink-0 text-right">
                                    <p className="m-0 text-[13px] font-semibold text-ink-soft">
                                        {role.usersCount ?? 0} user
                                        {(role.usersCount ?? 0) === 1 ? "" : "s"}
                                    </p>
                                    <p className="m-0 text-[13px] text-ink-muted">
                                        {role.permissionsCount ?? 0} permissions
                                    </p>
                                </div>

                                <ChevronRight
                                    className="h-4 w-4 shrink-0 text-ink-muted"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </SettingsCard>
    );
}