import { DISPATCH_STATUS } from "../../data/dispatchData";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Pill } from "../ui/Pill";

function Row({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b border-line-soft py-2.5 last:border-0">
            <dt className="m-0 text-[12.5px] text-ink-muted">{label}</dt>
            <dd className="m-0 text-right text-[12.5px] font-semibold text-ink">{value}</dd>
        </div>
    );
}

/** Read-only summary of a confirmed dispatch. */
export function TripDetailsDialog({ trip, onClose }) {
    if (!trip) return null;
    const meta = DISPATCH_STATUS[trip.status] ?? DISPATCH_STATUS.awaiting;

    return (
        <Modal
            open
            onClose={onClose}
            title={`${trip.id} details`}
            description={`${trip.orderId} · ${trip.customer}`}
            footer={<Button onClick={onClose}>Close</Button>}
        >
            <dl className="m-0">
                <Row label="Route" value={`${trip.from} → ${trip.to}`} />
                <Row label="Pickup" value={trip.pickup} />
                <Row label="Driver" value={trip.driver} />
                <Row label="Truck" value={trip.truck} />
                <Row label="Status" value={<Pill tone={meta.tone}>{meta.label}</Pill>} />
                <Row
                    label="Response window"
                    value={
                        trip.confirmedNote
                            ? trip.confirmedNote
                            : trip.window.label
                    }
                />
            </dl>
        </Modal>
    );
}
