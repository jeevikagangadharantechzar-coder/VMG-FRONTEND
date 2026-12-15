import { formatRelativeTime } from "../../../utils/settings";
import { Avatar } from "../../ui/Avatar";
import { DataTable } from "../../ui/DataTable";
import { Pill } from "../../ui/Pill";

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

function buildColumns(currentUserId) {
    return [
        {
            key: "user",
            header: "User",
            render: (user) => {
                const isSelf = user.id === currentUserId;

                return (
                    <div className="flex items-center gap-2.5">
                        <Avatar name={user.name} size="md" />
                        <div className="min-w-0">
                            <p className="m-0 truncate text-[15px] leading-5 font-semibold text-ink">
                                {user.name}
                                {isSelf && (
                                    <span className="ml-1.5 text-[13px] font-semibold text-primary">
                                        You
                                    </span>
                                )}
                            </p>
                            <p className="m-0 truncate text-[13px] leading-5 text-ink-muted">
                                {user.email}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "role",
            header: "Role",
            render: (user) => <Pill tone="primary">{user.role?.name ?? "No role"}</Pill>,
        },
        {
            key: "lastActive",
            header: "Last active",
            className: "whitespace-nowrap text-ink-muted",
            render: (user) => formatRelativeTime(user.lastLoginAt, "Never signed in"),
        },
        {
            key: "status",
            header: "Status",
            render: (user) => (
                <Pill tone={STATUS_TONES[user.status] ?? "neutral"}>
                    {STATUS_LABELS[user.status] ?? user.status}
                </Pill>
            ),
        },
    ];
}

/** Team members table built on the shared DataTable. */
export function UsersTable({ users, currentUserId, onEdit }) {
    return (
        <DataTable
            columns={buildColumns(currentUserId)}
            rows={users}
            rowKey={(user) => user.id}
            onRowClick={onEdit}
            minWidth={640}
            emptyTitle="No team members match these filters"
            emptyDescription="Try a different search term, role or status."
        />
    );
}
