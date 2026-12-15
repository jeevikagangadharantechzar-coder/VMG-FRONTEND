import { KeyRound, Pencil, UserCheck, UserX } from "lucide-react";
import {
    DRIVER_STATUS_LABELS,
    DRIVER_STATUS_TONES,
    getDriverStatusToggle,
} from "../../utils/drivers";
import { formatRelativeTime, formatTimestamp } from "../../utils/settings";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";

const BASE_COLUMNS = [
    {
        key: "driver",
        header: "Driver",
        render: (driver) => (
            <div className="flex items-center gap-2.5">
                <Avatar name={driver.name} size="md" />
                <div className="min-w-0">
                    <p className="m-0 truncate text-[15px] leading-5 font-semibold text-ink">
                        {driver.name}
                    </p>
                    <p className="m-0 truncate text-[13px] leading-5 text-ink-muted">
                        {driver.email}
                    </p>
                </div>
            </div>
        ),
    },
    {
        key: "phone",
        header: "Phone",
        className: "whitespace-nowrap",
        render: (driver) => driver.phone ?? "—",
    },
    {
        key: "lastActive",
        header: "Last active",
        className: "whitespace-nowrap text-ink-muted",
        render: (driver) => formatRelativeTime(driver.lastLoginAt, "Never signed in"),
    },
    {
        key: "joined",
        header: "Joined",
        className: "whitespace-nowrap text-ink-muted",
        render: (driver) => formatTimestamp(driver.createdAt, "—"),
    },
    {
        key: "status",
        header: "Status",
        render: (driver) => (
            <Pill tone={DRIVER_STATUS_TONES[driver.status] ?? "neutral"}>
                {DRIVER_STATUS_LABELS[driver.status] ?? driver.status}
            </Pill>
        ),
    },
];

/** Drivers table built on the shared DataTable. */
export function DriversTable({
    drivers,
    emptyLabel = "drivers",
    emptyDescription = "Drivers matching this status will appear here.",
    onEdit,
    onResetPassword,
    onToggleStatus,
}) {
    const hasActions = Boolean(onEdit || onResetPassword || onToggleStatus);
    const columns = hasActions
        ? [
              ...BASE_COLUMNS,
              {
                  key: "actions",
                  header: "Actions",
                  className: "whitespace-nowrap",
                  render: (driver) => {
                      const toggle = getDriverStatusToggle(driver);
                      const ToggleIcon = toggle?.isDeactivate ? UserX : UserCheck;
                      return (
                          <div className="flex items-center gap-1.5">
                              {onEdit && (
                                  <Button
                                      variant="secondary"
                                      size="sm"
                                      aria-label={`Edit ${driver.name}`}
                                      onClick={(event) => {
                                          event.stopPropagation();
                                          onEdit(driver);
                                      }}
                                  >
                                      <Pencil className="h-3.5 w-3.5" strokeWidth={2.2} />
                                      Edit
                                  </Button>
                              )}
                              {onResetPassword && (
                                  <Button
                                      variant="secondary"
                                      size="sm"
                                      aria-label={`Reset password for ${driver.name}`}
                                      onClick={(event) => {
                                          event.stopPropagation();
                                          onResetPassword(driver);
                                      }}
                                  >
                                      <KeyRound className="h-3.5 w-3.5" strokeWidth={2.2} />
                                      Reset password
                                  </Button>
                              )}
                              {onToggleStatus && toggle && (
                                  <Button
                                      variant={toggle.isDeactivate ? "danger" : "soft"}
                                      size="sm"
                                      aria-label={`${toggle.label} ${driver.name}`}
                                      onClick={(event) => {
                                          event.stopPropagation();
                                          onToggleStatus(driver);
                                      }}
                                  >
                                      <ToggleIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
                                      {toggle.label}
                                  </Button>
                              )}
                          </div>
                      );
                  },
              },
          ]
        : BASE_COLUMNS;

    return (
        <DataTable
            columns={columns}
            rows={drivers}
            minWidth={hasActions ? 900 : 720}
            rowKey={(driver) => driver.id}
            onRowClick={onEdit}
            emptyTitle={`No${emptyLabel ? ` ${emptyLabel}` : ""} drivers`}
            emptyDescription={emptyDescription}
        />
    );
}
