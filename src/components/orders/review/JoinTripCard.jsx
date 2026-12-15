import { GitMerge } from "lucide-react";
import { Button } from "../../ui/Button";

/**
 * Suggests pairing the one-way order under review with open trips on the same
 * route so the truck does not drive back empty.
 */
export function JoinTripCard({ order, matches, onNewTrip, onReviewMatches }) {
    if (!order || order.tripType !== "1 way" || matches.length === 0) return null;

    const count = matches.length;
    const isSingle = count === 1;

    return (
        <section className="rounded-xl bg-warning-soft px-4 py-4">
            <h2 className="m-0 flex items-center gap-2 text-[16px] leading-6 font-semibold text-ink">
                <GitMerge
                    className="h-[18px] w-[18px] shrink-0 text-warning"
                    strokeWidth={2.2}
                    aria-hidden="true"
                />
                Join an existing one-way trip?
            </h2>

            <p className="m-0 mt-2 text-[13.5px] leading-[21px] text-ink-soft">
                {isSingle ? "1 one-way trip ends" : `${count} one-way trips end`} near this
                pickup, {isSingle ? "is" : "are"} not completed, and fit the timing,
                capacity and goods type.
            </p>

            <div className="mt-3.5 flex items-center gap-2">
                <Button variant="secondary" size="md" className="flex-1" onClick={onNewTrip}>
                    New trip
                </Button>
                <Button size="md" className="flex-1" onClick={onReviewMatches}>
                    <GitMerge className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                    Review matches
                </Button>
            </div>
        </section>
    );
}
