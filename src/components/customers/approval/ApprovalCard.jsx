import { cn } from "../../../utils/cn";
import { Card } from "../../ui/Card";
import { Pill } from "../../ui/Pill";

/** Review card with a title and a completion badge in the header. */
export function ApprovalCard({
    title,
    badge = true,
    complete = true,
    children,
    className = "",
    bodyClassName = "",
}) {
    return (
        <Card className={cn("overflow-hidden", className)}>
            <div className="flex items-center justify-between gap-4 border-b border-line-soft px-5 py-4">
                <h2 className="m-0 text-[17px] leading-6 font-semibold text-ink">
                    {title}
                </h2>
                {badge && (
                    <Pill
                        tone={complete ? "success" : "warning"}
                        className="shrink-0 py-0.5 text-[12px]"
                    >
                        {complete ? "Complete" : "Incomplete"}
                    </Pill>
                )}
            </div>
            <div className={cn("px-5 py-5", bodyClassName)}>{children}</div>
        </Card>
    );
}
