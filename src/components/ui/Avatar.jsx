function initials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
}

const SIZES = {
    sm: "h-7 w-7 text-[10px]",
    md: "h-9 w-9 text-[11px]",
    lg: "h-10 w-10 text-[12px]",
};

export function Avatar({ name, size = "md", className = "" }) {
    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-bold text-white ${SIZES[size] ?? SIZES.md
                } ${className}`}
            aria-hidden="true"
        >
            {initials(name) || "VM"}
        </span>
    );
}
