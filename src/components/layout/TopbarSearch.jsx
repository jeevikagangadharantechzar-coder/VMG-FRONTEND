import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function TopbarSearch({ value, onChange, onSubmit }) {
    const inputRef = useRef(null);
    const [internalValue, setInternalValue] = useState("");

    // Works either controlled (value + onChange) or on its own, so the field is
    // always typable.
    const isControlled = typeof onChange === "function";
    const currentValue = isControlled ? (value ?? "") : internalValue;
    const handleChange = isControlled
        ? onChange
        : (event) => setInternalValue(event.target.value);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                inputRef.current?.focus();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    return (
        <form
            role="search"
            className="relative hidden min-w-0 flex-1 md:block md:max-w-[430px]"
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit?.(currentValue.trim());
            }}
        >
            <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={2}
                aria-hidden="true"
            />
            <input
                ref={inputRef}
                type="search"
                value={currentValue}
                onChange={handleChange}
                placeholder="Search trips, orders, customers, invoices"
                aria-label="Search"
                className="h-9 w-full rounded-control border border-line-soft bg-surface-subtle pr-14 pl-9 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/15 focus:outline-none"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-line-soft bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                ⌘K
            </kbd>
        </form>
    );
}
