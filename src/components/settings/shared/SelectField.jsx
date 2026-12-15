import { Select } from "../../ui/Select";

export function SelectField({
    id,
    label,
    value,
    onChange,
    options,
    hint,
    error,
    disabled = false,
    className = "",
}) {
    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            <label
                htmlFor={id}
                className="text-[13px] leading-[18px] font-semibold text-ink-soft"
            >
                {label}
            </label>
            <Select
                id={id}
                label={label}
                value={value}
                onChange={onChange}
                options={options}
                size="md"
                disabled={disabled}
            />
            {error ? (
                <p className="m-0 text-[13px] leading-4 text-danger">{error}</p>
            ) : hint ? (
                <p className="m-0 text-[13px] leading-4 text-ink-muted">{hint}</p>
            ) : null}
        </div>
    );
}