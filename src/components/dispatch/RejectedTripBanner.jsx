import { TriangleAlert } from "lucide-react";
import { Button } from "../ui/Button";

/**
 * Highlights the most recent rejected trip. The trip goes back into the
 * assignment queue until a new driver and truck are picked.
 */
export function RejectedTripBanner({ trip, onReassign }) {
    if (!trip?.rejection) return null;

    return (
        <div
            className="flex flex-col gap-3 rounded-xl border border-warning-border bg-warning-soft px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            role="status"
        >
            <div className="flex min-w-0 items-start gap-3">
                <TriangleAlert
                    className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                    strokeWidth={2}
                    aria-hidden="true"
                />
                <div className="min-w-0">
                    <p className="m-0 text-[13px] leading-5 font-bold text-warning">
                        {trip.id} was rejected by {trip.rejection.by}
                    </p>
                    <p className="m-0 mt-0.5 text-[12.5px] leading-5 text-warning">
                        Reason: “{trip.rejection.reason}”
                        {trip.rejection.after && ` Rejected ${trip.rejection.after} after assignment.`}{" "}
                        The trip has returned to assignment.
                    </p>
                </div>
            </div>

            <Button
                size="sm"
                className="shrink-0 self-start sm:self-auto"
                onClick={() => onReassign(trip)}
            >
                Reassign now
            </Button>
        </div>
    );
}
