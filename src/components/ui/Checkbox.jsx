import { Check } from "lucide-react";

const SIZES = {
    md: {
        label: "gap-2 text-[15px]",
        box: "h-4 w-4",
        check: "h-3 w-3",
    },
    sm: {
        label: "gap-1.5 text-[12px]",
        box: "h-3.5 w-3.5",
        check: "h-2.5 w-2.5",
    },
};

export function Checkbox({
    id,
    label,
    checked,
    onChange,
    disabled = false,
    size = "md",
    ariaLabel,
    className = "",
}) {
    const sizing = SIZES[size] ?? SIZES.md;

    return (
        <label
            htmlFor={id}
            className={`inline-flex cursor-pointer items-center font-normal text-ink-soft select-none ${sizing.label} ${disabled ? "cursor-not-allowed opacity-60" : ""
                } ${className}`}
        >
            <span
                className={`relative inline-flex shrink-0 items-center justify-center ${sizing.box}`}
            >
                <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={onChange}
                    disabled={disabled}
                    aria-label={ariaLabel || undefined}
                    className={`peer absolute inset-0 cursor-pointer appearance-none rounded border border-line bg-surface transition-colors checked:border-primary checked:bg-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-surface-muted ${sizing.box}`}
                />
                <Check
                    className={`pointer-events-none relative z-10 text-white opacity-0 transition-opacity peer-checked:opacity-100 ${sizing.check}`}
                    strokeWidth={3}
                    aria-hidden="true"
                />
            </span>
            <span>{label}</span>
        </label>
    );
}

