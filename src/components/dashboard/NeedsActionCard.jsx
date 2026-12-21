import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/cn";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

const ICON_TONES = {
    primary: "bg-primary-soft text-primary",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
};

export function NeedsActionCard({ items }) {
    return (
        <Card className="flex flex-col">
            <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
                <h2 className="m-0 font-semibold text-ink">
                    Needs action
                    <span className="ml-1.5 text-[12px] font-normal text-ink-muted">
                        {items.length} item{items.length === 1 ? "" : "s"}
                    </span>
                </h2>
                <Link
                    to="/dispatch"
                    className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary no-underline hover:underline"
                >
                    View all
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
            </div>

            <ul className="m-0 flex list-none flex-col p-0">
                {items.map((item) => {
                    const Icon = item.icon;
                    return (
                        <li
                            key={item.id}
                            className="flex flex-wrap items-center gap-3 border-t border-line-soft px-4 py-2.5 transition-colors hover:bg-surface-subtle/70 sm:flex-nowrap sm:px-5"
                        >
                            <span
                                className={cn(
                                    "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                                    ICON_TONES[item.tone] ?? ICON_TONES.primary,
                                )}
                                aria-hidden="true"
                            >
                                <Icon className="h-4 w-4" strokeWidth={2} />
                            </span>

                            <div className="min-w-0 flex-1">
                                <p className="m-0 text-[14px] leading-5 font-semibold text-ink">
                                    {item.title}
                                    <span className="mx-1.5 font-normal text-ink-muted">·</span>
                                    <span className="font-medium text-primary">{item.reference}</span>
                                </p>
                                <p className="m-0 text-[12.5px] leading-[18px] text-ink-muted">
                                    {item.detail}
                                </p>
                            </div>

                            <Button
                                to={item.to}
                                variant="secondary"
                                size="sm"
                                className="h-7 shrink-0 px-2.5 text-[11px]"
                            >
                                {item.action}
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
}
