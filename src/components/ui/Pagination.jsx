import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

// Rows-per-page choices for the optional dropdown. Capped at 100 to
// match the backend pagination validator (`limit` max 100).
const DEFAULT_PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

export function Pagination({
    page,
    totalPages,
    onChange,
    // Optional "Rows per page" dropdown: rendered only when the page
    // passes `pageSize` + `onPageSizeChange`, so pages that omit them
    // keep the plain prev/next control.
    pageSize,
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
    onPageSizeChange,
}) {
    const pageSizeControl =
        pageSize != null && typeof onPageSizeChange === "function" ? (
            <label className="mr-2 flex items-center gap-2 text-[12px] whitespace-nowrap text-ink-muted">
                Rows per page
                <span className="relative">
                    <select
                        aria-label="Rows per page"
                        value={pageSize}
                        onChange={(event) =>
                            onPageSizeChange(Number(event.target.value))
                        }
                        className="h-7 cursor-pointer appearance-none rounded-control border border-line-soft bg-surface pr-7 pl-2 text-[11px] font-semibold text-ink-soft transition-colors hover:border-primary-border focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                    >
                        {pageSizeOptions.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        className="pointer-events-none absolute top-1/2 right-1.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                </span>
            </label>
        ) : null;

    if (totalPages <= 1) {
        return (
            <div className="flex items-center gap-1">
                {pageSizeControl}
                <button
                    type="button"
                    disabled
                    className="inline-flex h-7 w-7 items-center justify-center rounded-control border border-line-soft text-ink-muted disabled:opacity-40"
                    aria-label="Previous page"
                >
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-control bg-primary px-2 text-[11px] font-bold text-white">
                    1
                </span>
                <button
                    type="button"
                    disabled
                    className="inline-flex h-7 w-7 items-center justify-center rounded-control border border-line-soft text-ink-muted disabled:opacity-40"
                    aria-label="Next page"
                >
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
            </div>
        );
    }

    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

    return (
        <div className="flex items-center gap-1">
            {pageSizeControl}
            <button
                type="button"
                onClick={() => onChange(Math.max(1, page - 1))}
                disabled={page === 1}
                className="inline-flex h-7 w-7 items-center justify-center rounded-control border border-line-soft text-ink-soft transition-colors hover:border-primary-border hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
            >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
            </button>

            {pages.map((pageNumber) => (
                <button
                    key={pageNumber}
                    type="button"
                    onClick={() => onChange(pageNumber)}
                    aria-current={pageNumber === page ? "page" : undefined}
                    className={
                        pageNumber === page
                            ? "inline-flex h-7 min-w-7 items-center justify-center rounded-control bg-primary px-2 text-[11px] font-bold text-white"
                            : "inline-flex h-7 min-w-7 items-center justify-center rounded-control border border-line-soft px-2 text-[11px] font-semibold text-ink-soft transition-colors hover:border-primary-border hover:bg-primary-soft"
                    }
                >
                    {pageNumber}
                </button>
            ))}

            <button
                type="button"
                onClick={() => onChange(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="inline-flex h-7 w-7 items-center justify-center rounded-control border border-line-soft text-ink-soft transition-colors hover:border-primary-border hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
            >
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
        </div>
    );
}