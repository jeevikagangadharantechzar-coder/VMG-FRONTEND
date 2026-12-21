import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * Searchable single-select for long option lists (e.g. ~100 customers).
 *
 * A native <select> popup cannot be height-capped reliably — the browser
 * renders every option, so the panel overflowed past the bottom of the
 * dialog. This renders its own listbox instead: the panel is never wider
 * than the field, is capped at max-h-56, and scrolls.
 *
 * Controlled like Select: `value` is the selected option's value (""
 * when nothing is chosen) and onChange(nextValue) fires when an option
 * is picked, or with "" as soon as the typed text no longer matches the
 * current selection (so a stale selection is never submitted).
 *
 * When nothing matches, an optional `onEmptyAction(query)` renders an
 * action row under the empty message (e.g. "+ Add customer") so the user
 * can create the missing entry instead of hitting a dead end.
 * `emptyActionLabel` accepts a string or a (trimmedQuery) => string fn.
 */
export function SearchableSelect({
    id,
    label,
    placeholder = "Select…",
    value,
    options,
    onChange,
    disabled = false,
    emptyMessage = "No options match your search.",
    emptyActionLabel,
    onEmptyAction,
    className = "",
}) {
    const [open, setOpen] = useState(false);
    // null = not being edited, so the input shows the selected label (or
    // the placeholder). A string means the user is typing a search.
    const [query, setQuery] = useState(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef(null);
    const listRef = useRef(null);
    const optionRefs = useRef([]);

    const selected = options.find((option) => option.value === value) ?? null;

    const filteredOptions = useMemo(() => {
        if (query === null) return options;
        const needle = query.trim().toLowerCase();
        if (!needle) return options;
        return options.filter((option) =>
            option.label.toLowerCase().includes(needle),
        );
    }, [options, query]);

    // Keep the keyboard-highlighted row visible inside the capped panel.
    // Scrolls only the panel itself, not the surrounding dialog.
    useEffect(() => {
        const list = listRef.current;
        const option = optionRefs.current[activeIndex];
        if (!open || !list || !option) return;
        if (option.offsetTop < list.scrollTop) {
            list.scrollTop = option.offsetTop;
        } else if (
            option.offsetTop + option.clientHeight >
            list.scrollTop + list.clientHeight
        ) {
            list.scrollTop =
                option.offsetTop + option.clientHeight - list.clientHeight;
        }
    }, [activeIndex, open]);

    const openList = () => {
        if (disabled) return;
        const selectedIndex = selected
            ? filteredOptions.findIndex((option) => option.value === value)
            : -1;
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(true);
    };

    const closeList = () => {
        setOpen(false);
        setQuery(null);
    };

    const selectOption = (option) => {
        onChange(option.value);
        closeList();
    };

    const handleInputChange = (event) => {
        const text = event.target.value;
        setQuery(text);
        setOpen(true);
        setActiveIndex(0);
        if (value && text !== selected?.label) onChange("");
    };

    const handleKeyDown = (event) => {
        if (disabled) return;
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) {
                openList();
            } else {
                setActiveIndex((current) =>
                    Math.min(current + 1, Math.max(filteredOptions.length - 1, 0)),
                );
            }
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
                openList();
            } else {
                setActiveIndex((current) => Math.max(current - 1, 0));
            }
        } else if (event.key === "Enter") {
            const option = open ? filteredOptions[activeIndex] : undefined;
            if (option) {
                event.preventDefault();
                selectOption(option);
            } else if (open && onEmptyAction) {
                // No match to pick — Enter triggers the empty-state action
                // (e.g. "Add customer") with the typed search text.
                event.preventDefault();
                onEmptyAction((query ?? "").trim());
            }
        } else if (event.key === "Escape") {
            // Stop the enclosing Modal's Escape handler from closing the
            // whole dialog when only the listbox should close.
            event.stopPropagation();
            closeList();
        } else if (event.key === "Tab") {
            closeList();
        }
    };

    const handleFocus = (event) => {
        openList();
        // Select the shown label so typing starts a search instead of
        // appending to the current selection.
        if (query === null && selected) event.currentTarget.select();
    };

    const handleBlur = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeList();
    };

    const toggleList = () => {
        if (disabled) return;
        if (open) {
            closeList();
        } else {
            inputRef.current?.focus();
            openList();
        }
    };

    const activeOption = open ? filteredOptions[activeIndex] : undefined;
    const trimmedQuery = (query ?? "").trim();
    const resolvedEmptyActionLabel =
        typeof emptyActionLabel === "function"
            ? emptyActionLabel(trimmedQuery)
            : (emptyActionLabel ?? "Add new");

    return (
        <div className={cn("relative", className)} onBlur={handleBlur}>
            <input
                ref={inputRef}
                id={id}
                type="text"
                role="combobox"
                aria-label={label}
                aria-expanded={open}
                aria-controls={`${id}-listbox`}
                aria-activedescendant={
                    activeOption ? `${id}-option-${activeIndex}` : undefined
                }
                aria-autocomplete="list"
                autoComplete="off"
                value={query ?? selected?.label ?? ""}
                placeholder={placeholder}
                disabled={disabled}
                onChange={handleInputChange}
                onFocus={handleFocus}
                onKeyDown={handleKeyDown}
                className="h-9 w-full cursor-text rounded-control border border-line-soft bg-surface pr-8 pl-3 text-[12px] font-medium text-ink-soft transition-colors placeholder:font-normal placeholder:text-ink-muted hover:border-primary-border focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted"
            />
            <button
                type="button"
                tabIndex={-1}
                aria-label={open ? "Close options" : "Open options"}
                disabled={disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={toggleList}
                className="absolute top-1/2 right-2.5 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center text-ink-muted disabled:cursor-not-allowed"
            >
                <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")}
                    strokeWidth={2}
                    aria-hidden="true"
                />
            </button>

            {open && !disabled && (
                <ul
                    ref={listRef}
                    id={`${id}-listbox`}
                    role="listbox"
                    className="absolute top-full right-0 left-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-control border border-line-soft bg-surface py-1 shadow-lg"
                >
                    {filteredOptions.length === 0 ? (
                        <li className="px-3 py-2 text-[12px] text-ink-muted">
                            {emptyMessage}
                            {onEmptyAction && (
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    // mousedown fires before the input blur closes the list
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => onEmptyAction(trimmedQuery)}
                                    className="mt-1.5 flex w-full cursor-pointer items-center gap-1.5 rounded-control px-1 py-1 text-left text-[12px] font-semibold text-primary transition-colors hover:bg-primary-soft/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                                >
                                    <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
                                    <span className="min-w-0 truncate">
                                        {resolvedEmptyActionLabel}
                                    </span>
                                </button>
                            )}
                        </li>
                    ) : (
                        filteredOptions.map((option, index) => (
                            <li
                                key={option.value}
                                id={`${id}-option-${index}`}
                                role="option"
                                aria-selected={option.value === value}
                            >
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    title={option.label}
                                    ref={(element) => {
                                        optionRefs.current[index] = element;
                                    }}
                                    // mousedown fires before the input blur closes the list
                                    onMouseDown={(event) => event.preventDefault()}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => selectOption(option)}
                                    className={cn(
                                        "flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition-colors",
                                        index === activeIndex
                                            ? "bg-primary-soft"
                                            : "hover:bg-primary-soft/60",
                                        option.value === value
                                            ? "font-semibold text-ink"
                                            : "text-ink-soft",
                                    )}
                                >
                                    <span className="min-w-0 flex-1 truncate">
                                        {option.label}
                                    </span>
                                    {option.value === value && (
                                        <Check
                                            className="h-3.5 w-3.5 shrink-0 text-primary"
                                            strokeWidth={2.4}
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}
