import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { buttonClassName } from "./buttonStyles";

export function Button({
    variant = "primary",
    size = "md",
    fullWidth = false,
    loading = false,
    className = "",
    children,
    disabled = false,
    type = "button",
    to,
    href,
    ...props
}) {
    const classes = buttonClassName({ variant, size, fullWidth, className });
    const content = (
        <>
            {loading && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            )}
            {children}
        </>
    );

    if (to) {
        return (
            <Link to={to} className={classes} {...props}>
                {content}
            </Link>
        );
    }

    if (href) {
        return (
            <a href={href} className={classes} {...props}>
                {content}
            </a>
        );
    }

    return (
        <button
            type={type}
            className={classes}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...props}
        >
            {content}
        </button>
    );
}
