import { cn } from "../../utils/cn";

/**
 * Common table used across the app.
 *
 * Columns are declared as data, so each page only supplies its headings and
 * cell renderers instead of re-implementing <table> markup:
 *
 *   const columns = [
 *       { key: "name", header: "Customer", className: "font-bold text-ink" },
 *       { key: "status", header: "Status", render: (row) => <Pill>{row.status}</Pill> },
 *   ];
 *   <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} />
 */
export function DataTable({
    columns,
    rows = [],
    rowKey = (row, index) => row?.id ?? index,
    rowClassName,
    onRowClick,
    rowClickable,
    emptyTitle = "No records found",
    emptyDescription,
    emptyAction,
    minWidth = 640,
    className = "",
    tableClassName = "",
    headerRowClassName,
    headCellClassName = "px-4 py-2.5 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase",
    cellClassName = "px-4 py-3.5 text-[15px]",
    bodyClassName = "text-ink-soft",
}) {
    return (
        <div className={cn("table-scroll max-w-full overflow-x-auto", className)}>
            <table
                className={cn("w-full border-collapse text-left", tableClassName)}
                style={{ minWidth }}
            >
                <thead>
                    <tr className={cn("border-y border-line-soft", headerRowClassName)}>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                                className={cn(headCellClassName, column.headerClassName)}
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody className={bodyClassName}>
                    {rows.length === 0 ? (
                        <tr>
                            <td colSpan={columns.length} className="px-4 py-14 text-center">
                                <p className="m-0 text-[13px] font-semibold text-ink">
                                    {emptyTitle}
                                </p>
                                {emptyDescription && (
                                    <p className="m-0 mt-1 text-[12px] text-ink-muted">
                                        {emptyDescription}
                                    </p>
                                )}
                                {emptyAction && <div className="mt-3">{emptyAction}</div>}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, index) => (
                            <tr
                                key={rowKey(row, index)}
                                onClick={
                                    onRowClick &&
                                    (!rowClickable || rowClickable(row, index))
                                        ? () => onRowClick(row, index)
                                        : undefined
                                }
                                className={cn(
                                    "border-b border-line-soft transition-colors last:border-0",
                                    onRowClick &&
                                        (!rowClickable || rowClickable(row, index)) &&
                                        "cursor-pointer",
                                    rowClassName
                                        ? rowClassName(row, index)
                                        : "hover:bg-surface-subtle",
                                )}
                            >
                                {columns.map((column) => (
                                    <td
                                        key={column.key}
                                        className={cn(cellClassName, column.className)}
                                    >
                                        {column.render
                                            ? column.render(row, index)
                                            : row[column.key]}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
