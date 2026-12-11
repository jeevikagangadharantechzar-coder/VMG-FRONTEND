import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, totalPages, onChange }) {
    if (totalPages <= 1) {
        return (
            <div className="flex items-center gap-1">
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