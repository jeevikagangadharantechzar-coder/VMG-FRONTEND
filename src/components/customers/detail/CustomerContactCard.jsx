import { Avatar } from "../../ui/Avatar";
import { Card } from "../../ui/Card";
import { cn } from "../../../utils/cn";

const CONTACT_ROWS = [
    { key: "email", label: "Mail" },
    { key: "mobileNo", label: "Mobile no" },
    { key: "phoneNo", label: "Phone no" },
    { key: "ext", label: "Ext" },
    { key: "faxNo", label: "Fax no" },
];

const hasValue = (value) =>
    value !== null && value !== undefined && value !== "";

function ContactBlock({ contact }) {
    // Hide the block entirely when the API returns no contact / no values.
    const rows = contact
        ? CONTACT_ROWS.filter((row) => hasValue(contact[row.key]))
        : [];
    if (!contact || (!hasValue(contact.fullName) && rows.length === 0)) {
        return null;
    }

    return (
        <div className="px-4 py-4 sm:px-5">
            <div className="flex items-center gap-3">
                <Avatar name={contact.fullName} size="md" />
                <div className="min-w-0">
                    <p className="m-0 truncate text-[14px] leading-5 font-semibold text-ink">
                        {contact.fullName}
                    </p>
                    {contact.role && (
                        <p className="m-0 mt-0.5 truncate text-[12px] text-ink-muted">
                            {contact.role}
                        </p>
                    )}
                </div>
            </div>

            {rows.length > 0 && (
                <dl className="m-0 mt-3 flex flex-col gap-2">
                    {rows.map((row) => (
                        <div
                            key={row.key}
                            className="flex items-start justify-between gap-4"
                        >
                            <dt className="shrink-0 text-[12.5px] leading-[18px] text-ink-muted">
                                {row.label}
                            </dt>
                            <dd className="m-0 min-w-0 text-right text-[13px] leading-[18px] font-semibold break-words text-ink">
                                {contact[row.key]}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
        </div>
    );
}

/** Operation, finance or POD contacts (primary + secondary). Hidden when no contact is returned. */
export function CustomerContactCard({
    title,
    description,
    group,
    className = "",
}) {
    if (!group?.primary && !group?.secondary) return null;

    return (
        <Card className={cn("overflow-hidden", className)}>
            <div className="border-b border-line-soft px-4 py-4 sm:px-5">
                <h2 className="m-0 text-[17px] leading-6 font-semibold text-ink">
                    {title}
                </h2>
                {description && (
                    <p className="m-0 mt-0.5 text-[12.5px] leading-[18px] text-ink-muted">
                        {description}
                    </p>
                )}
            </div>

            <ContactBlock contact={group?.primary} />

            {group?.secondary && (
                <div className="border-t border-line-soft">
                    <ContactBlock contact={group?.secondary} />
                </div>
            )}
        </Card>
    );
}
