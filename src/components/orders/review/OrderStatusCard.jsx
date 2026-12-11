import { Check } from "lucide-react";
import { Card } from "../../ui/Card";
import { cn } from "../../../utils/cn";

/** Vertical progress timeline shown beside the booking details. */
export function OrderStatusCard({ steps }) {
    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4">
                <h2 className="m-0 font-semibold text-ink">Order status</h2>
            </div>

            <ol className="m-0 flex list-none flex-col gap-0 p-0 py-2">
                {steps.map((step, index) => {
                    const isLast = index === steps.length - 1;

                    return (
                        <li key={step.id} className="relative flex gap-3 px-4 py-2">
                            {!isLast && (
                                <span
                                    className="absolute top-8 bottom-0 left-[25px] w-px bg-line-soft"
                                    aria-hidden="true"
                                />
                            )}

                            <span
                                className={cn(
                                    "relative z-10 mt-1 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border",
                                    step.done
                                        ? "border-primary bg-primary text-white"
                                        : step.current
                                            ? "border-primary bg-surface ring-2 ring-primary/15"
                                            : "border-line bg-surface",
                                )}
                                aria-hidden="true"
                            >
                                {step.done && <Check className="h-2.5 w-2.5" strokeWidth={3.5} />}
                            </span>

                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        "m-0 text-[15px] font-semibold",
                                        step.done ? "text-ink" : "text-ink-soft",
                                    )}
                                >
                                    {step.label}
                                </p>
                                <p className="m-0 mt-0.5 text-[13px] leading-4 text-ink-muted">
                                    {step.detail}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </Card>
    );
}
