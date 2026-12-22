import { Bell, UserCheck, UserX } from "lucide-react";
import {
    CUSTOMER_STATUS_LABELS,
    CUSTOMER_STATUS_TONES,
    getCustomerStatusToggle,
} from "../../data/customersData";
import { Button } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Pill } from "../ui/Pill";
import { Link } from "react-router-dom";

function formatOutstanding(value) {
    if (value === null || value === undefined) return "—";
    return `RM ${value.toLocaleString("en-MY")}`;
}

function customerPath(customer) {
    if (customer.approvalId) {
        return `/customers/approvals/${customer.approvalId}`;
    }
    return customer.id ? `/customers/${customer.id}` : null;
}

const COLUMNS = [
    {
        key: "name",
        header: "Customer",
        className: "font-bold whitespace-nowrap text-ink",
        render: (customer) => {
            const path = customerPath(customer);
            return path ? (
                <Link
                    to={path}
                    className="text-ink no-underline transition-colors hover:text-primary hover:underline"
                >
                    {customer.name}
                </Link>
            ) : (
                customer.name
            );
        },
    },
    {
        key: "id",
        header: "Customer ID",
        className: "whitespace-nowrap text-ink-muted",
        render: (customer) =>
            customer.status === "pending" || customer.status === "rejected"
                ? "—"
                : customer.customerCode ?? customer.id ?? "—",
    },
    {
        key: "branchType",
        header: "Branch · Type",
        className: "whitespace-nowrap",
        render: (customer) => `${customer.branch} · ${customer.type}`,
    },
    {
        key: "billing",
        header: "Billing",
        className: "whitespace-nowrap",
        render: (customer) => customer.billing,
    },
    {
        key: "contact",
        header: "Operation contact",
        className: "whitespace-nowrap",
        render: (customer) => customer.contact,
    },
    {
        key: "outstanding",
        header: "Outstanding",
        className: "font-bold whitespace-nowrap text-ink",
        render: (customer) => formatOutstanding(customer.outstanding),
    },
    {
        key: "status",
        header: "Status",
        render: (customer) => (
            <Pill tone={CUSTOMER_STATUS_TONES[customer.status] ?? "neutral"}>
                {CUSTOMER_STATUS_LABELS[customer.status] ?? customer.status}
            </Pill>
        ),
    },
];

/** Customers table built on the shared DataTable. */
export function CustomersTable({
    customers,
    emptyLabel = "customers",
    emptyDescription = "Customers matching this status will appear here.",
    onOpen,
    onToggleStatus,
    onNotify,
}) {
    // The Actions column appears for status changes (customers.update) and/or
    // re-notifying admins about a pending approval (customers.approve).
    const showActions = Boolean(onToggleStatus || onNotify);
    const columns = showActions
        ? [
              ...COLUMNS,
              {
                  key: "actions",
                  header: "Actions",
                  className: "whitespace-nowrap",
                  render: (customer) => {
                      const toggle = onToggleStatus ? getCustomerStatusToggle(customer) : null;
                      if (toggle) {
                          const Icon = toggle.isDeactivate ? UserX : UserCheck;
                          return (
                              <Button
                                  variant={toggle.isDeactivate ? "danger" : "soft"}
                                  size="sm"
                                  aria-label={`${toggle.label} ${customer.name}`}
                                  onClick={(event) => {
                                      // Rows are clickable — don't open the customer.
                                      event.stopPropagation();
                                      onToggleStatus(customer);
                                  }}
                              >
                                  <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
                                  {toggle.label}
                              </Button>
                          );
                      }
                      if (onNotify && customer.status === "pending") {
                          return (
                              <Button
                                  variant="soft"
                                  size="sm"
                                  aria-label={`Notify admins about ${customer.name}`}
                                  onClick={(event) => {
                                      event.stopPropagation();
                                      onNotify(customer);
                                  }}
                              >
                                  <Bell className="h-3.5 w-3.5" strokeWidth={2.2} />
                                  Notify
                              </Button>
                          );
                      }
                      return null;
                  },
              },
          ]
        : COLUMNS;

    return (
        <DataTable
            columns={columns}
            rows={customers}
            minWidth={showActions ? 1080 : 940}
            rowKey={(customer) =>
                `${customer.id ?? customer.name}-${customer.branch}`
            }
            onRowClick={onOpen}
            rowClickable={(customer) => Boolean(customerPath(customer))}
            rowClassName={(customer) =>
                customer.status === "pending"
                    ? "bg-primary-soft/50 hover:bg-primary-soft/70"
                    : "hover:bg-surface-subtle"
            }
            emptyTitle={`No ${emptyLabel} customers`}
            emptyDescription={emptyDescription}
        />
    );
}
