import { ClipboardList, ReceiptText, Ticket } from "lucide-react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";

const CONTENT = {
    trips: {
        icon: ClipboardList,
        title: "Trip history",
        description:
            "Trips booked and completed for this customer will be listed here.",
        action: { label: "View orders", to: "/orders" },
    },
    invoices: {
        icon: ReceiptText,
        title: "Invoices",
        description:
            "Invoices raised for this customer and their payment status will appear here.",
        action: { label: "View invoices", to: "/invoices" },
    },
    tickets: {
        icon: Ticket,
        title: "Support tickets",
        description:
            "Tickets raised by this customer will appear here once support is connected.",
        action: { label: "View tickets", to: "/tickets" },
    },
};

/** Placeholder shown on the Trips, Invoices and Tickets tabs. */
export function CustomerActivityTab({ tab }) {
    const content = CONTENT[tab] ?? CONTENT.trips;
    const Icon = content.icon;

    return (
        <Card className="flex flex-col items-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon className="h-5 w-5" strokeWidth={2} />
            </span>
            <h2 className="m-0 mt-4 text-[17px] leading-6 font-semibold text-ink">
                {content.title}
            </h2>
            <p className="m-0 mt-1.5 max-w-sm text-[13px] leading-5 text-ink-muted">
                {content.description}
            </p>
            <Button
                variant="secondary"
                size="sm"
                to={content.action.to}
                className="mt-4"
            >
                {content.action.label}
            </Button>
        </Card>
    );
}
