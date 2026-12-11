import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "./Input";

const LABEL_CLASS = "text-[13px] leading-[18px] font-semibold text-ink-soft";

export function PasswordField({
    id,
    label,
    value,
    onChange,
    hint,
    error,
    autoComplete = "current-password",
    placeholder = "Enter your password",
    disabled = false,
    className = "",
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            <label htmlFor={id} className={LABEL_CLASS}>
                {label}
            </label>

            <div className="relative">
                <Input
                    id={id}
                    type={visible ? "text" : "password"}
                    className="pr-10"
                    placeholder={placeholder}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    disabled={disabled}
                    error={error}
                />
                <button
                    type="button"
                    className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                    disabled={disabled}
                >
                    {visible ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.9} />
                    ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.9} />
                    )}
                </button>
            </div>

            {error ? (
                <p className="m-0 text-[12px] leading-4 text-danger">{error}</p>
            ) : hint ? (
                <p className="m-0 text-[12px] leading-4 text-ink-muted">{hint}</p>
            ) : null}
        </div>
    );
}
