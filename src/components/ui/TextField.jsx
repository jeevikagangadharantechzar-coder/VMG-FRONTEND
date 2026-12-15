import { Input } from "./Input";

const LABEL_CLASS = "text-[13px] leading-[18px] font-semibold text-ink-soft";

export function TextField({ id, label, hint, error, className = "", ...props }) {
    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            <label htmlFor={id} className={LABEL_CLASS}>
                {label}
            </label>
            <Input id={id} error={error} {...props} />
            {error ? (
                <p className="m-0 text-[12px] leading-4 text-danger">{error}</p>
            ) : hint ? (
                <p className="m-0 text-[12px] leading-4 text-ink-muted">{hint}</p>
            ) : null}
        </div>
    );
}
