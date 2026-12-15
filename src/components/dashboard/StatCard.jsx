import { cn } from "../../utils/cn";
import { Card } from "../ui/Card";
import { StatValue } from "../ui/StatValue";

const ICON_TONES = {
    primary: "bg-primary text-primary-soft",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
};

export function StatCard({ label, value, note, icon: Icon, tone = "primary" }) {
    return (
        <Card className="p-4">
            <div className="flex items-center gap-2.5">
                {Icon && (
                    <span
                        className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                            ICON_TONES[tone] ?? ICON_TONES.primary,
                        )}
                        aria-hidden="true"
                    >
                        <Icon className="h-4 w-4" strokeWidth={2} />
                    </span>
                )}
                <p className="m-0 truncate text-[15px] font-medium text-ink-soft">
                    {label}
                </p>
            </div>

            <p className="m-0 mt-3 text-[28px] leading-8 font-bold tracking-[-0.02em] text-ink tabular-nums">
                <StatValue value={value} />
            </p>

            {note && (
                <p className="m-0 mt-1 truncate text-[13px] text-ink-muted">{note}</p>
            )}
        </Card>
    );
}
