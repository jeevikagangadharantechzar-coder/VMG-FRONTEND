import { Mail, Phone } from "lucide-react";
import { formatDateTime } from "../../../utils/orders";
import { Avatar } from "../../ui/Avatar";
import { Button } from "../../ui/Button";

function formatNoteTime(time) {
    if (!time) return "";
    const date = new Date(time);
    return Number.isNaN(date.getTime()) ? time : formatDateTime(time);
}
import { Card } from "../../ui/Card";

/** Customer contact block with call/email shortcuts and logged call notes. */
export function CustomerContactCard({ contact, notes = [] }) {
    return (
        <Card className="overflow-hidden">
            <div className="px-4 pt-4 pb-1 sm:px-5">
                <h2 className="m-0 text-[15px] font-semibold text-ink">
                    Customer contact
                </h2>
                <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                    Call the operation contact to verify data and price
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <Avatar name={contact.name} size="md" />

                <div className="min-w-0 flex-1">
                    <p className="m-0 truncate text-[13px] font-semibold text-ink">
                        {contact.name}
                        <span className="font-normal text-ink-muted"> · {contact.role}</span>
                    </p>
                    <p className="m-0 mt-0.5 truncate text-[11.5px] text-ink-muted">
                        {[contact.phone, contact.email].filter(Boolean).join(" · ") ||
                            "No contact details on file"}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    {contact.email && (
                        <Button
                            variant="secondary"
                            size="sm"
                            href={`mailto:${contact.email}`}
                            className="h-8 px-2.5 text-[12px]"
                        >
                            <Mail className="h-3.5 w-3.5" strokeWidth={2} />
                            Email
                        </Button>
                    )}
                    {contact.phone && (
                        <Button
                            variant="soft"
                            size="sm"
                            href={`tel:${contact.phone}`}
                            className="h-8 px-2.5 text-[12px]"
                        >
                            <Phone className="h-3.5 w-3.5" strokeWidth={2} />
                            Call
                        </Button>
                    )}
                </div>
            </div>

            <ul className="m-0 flex list-none flex-col gap-2 px-4 pb-4 sm:px-5">
                {notes.length === 0 ? (
                    <li className="rounded-lg bg-surface-muted px-3 py-2.5 text-[12px] leading-[18px] text-ink-muted">
                        No calls logged yet.
                    </li>
                ) : (
                    notes.map((note) => (
                        <li
                            key={`${note.time}-${note.text}`}
                            className="flex gap-3 rounded-lg bg-surface-muted px-3 py-2.5 text-[13px] leading-[18px] text-ink-soft"
                        >
                            <span className="w-[64px] shrink-0 font-semibold text-ink">
                                {formatNoteTime(note.time)}
                            </span>
                            <span>{note.text}</span>
                        </li>
                    ))
                )}
            </ul>
        </Card>
    );
}
