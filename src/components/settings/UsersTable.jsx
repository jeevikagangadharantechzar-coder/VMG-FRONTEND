import { KeyRound, Pencil, Trash2 } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { IconButton } from "../ui/IconButton";
import { StatusBadge } from "../ui/StatusBadge";
import { formatTimestamp } from "../../utils/settings";

const STATUS_TONES = {
    ACTIVE: "success",
    INACTIVE: "neutral",
    BLOCKED: "danger",
};

const STATUS_LABELS = {
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    BLOCKED: "Blocked",
};

const HEADINGS = [
    "Member",
    "Phone",
    "Role",
    "Status",
    "Last sign-in",
    "Actions",
];

export function UsersTable({
    users,
    canUpdate,
    canDelete,
    currentUserId,
    onEdit,
    onResetPassword,
    onDelete,
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                    <tr className="border-b border-line-soft bg-surface-subtle">
                        {HEADINGS.map((heading) => (
                            <th
                                key={heading}
                                scope="col"
                                className="px-4 py-2.5 text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase last:text-right"
                            >
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {users.length === 0 ? (
                        <tr>
                            <td colSpan={HEADINGS.length} className="px-4 py-12 text-center">
                                <p className="m-0 text-[13px] font-semibold text-ink">
                                    No team members match these filters
                                </p>
                                <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                    Try a different search term, role or status.
                                </p>
                            </td>
                        </tr>
                    ) : (
                        users.map((user) => {
                            const isSelf = user.id === currentUserId;

                            return (
                                <tr
                                    key={user.id}
                                    className="border-b border-line-soft transition-colors last:border-0 hover:bg-surface-subtle"
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2.5">
                                            <Avatar name={user.name} size="sm" />
                                            <div className="min-w-0">
                                                <p className="m-0 truncate text-[12.5px] font-semibold text-ink">
                                                    {user.name}
                                                    {isSelf && (
                                                        <span className="ml-1.5 text-[10px] font-semibold text-primary">
                                                            You
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="m-0 truncate text-[11px] text-ink-muted">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 text-[12px] whitespace-nowrap text-ink-soft">
                                        {user.phone || "—"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <StatusBadge tone="primary">{user.role?.name ?? "No role"}</StatusBadge>
                                    </td>

                                    <td className="px-4 py-3">
                                        <StatusBadge tone={STATUS_TONES[user.status] ?? "neutral"}>
                                            {STATUS_LABELS[user.status] ?? user.status}
                                        </StatusBadge>
                                    </td>

                                    <td className="px-4 py-3 text-[12px] whitespace-nowrap text-ink-muted">
                                        {formatTimestamp(user.lastLoginAt, "Never signed in")}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1.5">
                                            {canUpdate && (
                                                <IconButton
                                                    label={`Edit ${user.name}`}
                                                    onClick={() => onEdit(user)}
                                                    className="h-8 w-8"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                                                </IconButton>
                                            )}
                                            {canUpdate && !isSelf && (
                                                <IconButton
                                                    label={`Reset password for ${user.name}`}
                                                    onClick={() => onResetPassword(user)}
                                                    className="h-8 w-8"
                                                >
                                                    <KeyRound className="h-3.5 w-3.5" strokeWidth={2} />
                                                </IconButton>
                                            )}
                                            {canDelete && !isSelf && (
                                                <IconButton
                                                    label={`Remove ${user.name}`}
                                                    onClick={() => onDelete(user)}
                                                    className="h-8 w-8 text-danger hover:border-danger-border hover:bg-danger-soft"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                                                </IconButton>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}
