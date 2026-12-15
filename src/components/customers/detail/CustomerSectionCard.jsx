import { cn } from "../../../utils/cn";
import { Card } from "../../ui/Card";

/** Card with a titled header and a divider, used for the profile sections. */
export function CustomerSectionCard({
    title,
    description,
    children,
    className = "",
    bodyClassName = "",
}) {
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
            <div className={cn("px-4 py-4 sm:px-5 sm:py-5", bodyClassName)}>
                {children}
            </div>
        </Card>
    );
}
