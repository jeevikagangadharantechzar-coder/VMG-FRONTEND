import { cn } from "../../../utils/cn";

function valueOrDash(value) {
    if (value === null || value === undefined || value === "") return "\u2014";
    return value;
}

/** A labelled, read-only value inside the customer approval review. */
export function ApprovalField({ label, value, children, className = "" }) {
    return (
        <div className={cn("min-w-0", className)}>
            <dt className="m-0 text-[13px] leading-[18px] text-ink-muted">
                {label}
            </dt>
            <dd className="m-0 mt-1 text-[15px] leading-5 font-semibold break-words text-ink">
                {children ?? valueOrDash(value)}
            </dd>
        </div>
    );
}
