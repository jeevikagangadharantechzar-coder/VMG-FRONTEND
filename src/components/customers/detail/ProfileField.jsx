import { cn } from "../../../utils/cn";

function formatValue(value) {
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return value;
}

const isEmptyValue = (value) =>
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim() === "");

/** One labelled value inside a profile section. Hidden when the API returns no value. */
export function ProfileField({ label, value, href, className = "" }) {
    if (isEmptyValue(value)) return null;

    const display = formatValue(value);

    return (
        <div className={cn("min-w-0", className)}>
            <dt className="m-0 text-[13px] leading-[18px] text-ink-muted">
                {label}
            </dt>
            <dd className="m-0 mt-1 text-[15px] leading-5 font-semibold break-words text-ink">
                {href ? (
                    <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary no-underline hover:underline"
                    >
                        {display}
                    </a>
                ) : (
                    display
                )}
            </dd>
        </div>
    );
}
