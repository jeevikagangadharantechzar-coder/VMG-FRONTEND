import { Card } from "../ui/Card";
import { StatValue } from "../ui/StatValue";

export function RevenueCard({ revenue }) {
    const { months } = revenue;
    const max = Math.max(
        1,
        ...months.flatMap((month) => [month.invoiced, month.collected]),
    );

    // Keep the currency prefix and format only the digits.
    const totalMatch = String(revenue.total).match(/^(.*?)([\d,.]+)$/);
    const totalPrefix = totalMatch?.[1] ?? "";
    const totalValue = Number((totalMatch?.[2] ?? "0").replace(/,/g, ""));
    const formatTotal = (value) =>
        `${totalPrefix}${Math.round(value).toLocaleString("en-US")}`;

    return (
        <Card className="flex flex-col">
            <div className="px-4 pt-4 pb-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="m-0 font-semibold text-ink">
                            Revenue — December
                        </h2>
                        <p className="m-0 mt-0.5 text-[13px] text-ink-muted">
                            Invoiced vs collected
                        </p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-success-soft px-1.5 py-0.5 text-[10.5px] font-bold text-success">
                        {revenue.change} {revenue.comparison}
                    </span>
                </div>

                <p className="m-0 mt-3 text-[22px] leading-7 font-bold tracking-[-0.02em] text-ink tabular-nums">
                    <StatValue value={totalValue} format={formatTotal} />
                </p>
            </div>

            <div className="flex min-h-[130px] items-end gap-2 px-4 pb-1 sm:gap-3 sm:px-5">
                {months.map((month) => (
                    <div
                        key={month.label}
                        className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                    >
                        <div className="flex h-[96px] w-full items-end justify-center gap-1">
                            <span
                                className="w-full max-w-[9px] rounded-t-[3px] bg-primary"
                                style={{
                                    height: `${Math.max(4, (month.invoiced / max) * 100)}%`,
                                }}
                                title={`Invoiced: ${month.invoiced}k`}
                            />
                            <span
                                className="w-full max-w-[9px] rounded-t-[3px] bg-success"
                                style={{
                                    height: `${Math.max(4, (month.collected / max) * 100)}%`,
                                }}
                                title={`Collected: ${month.collected}k`}
                            />
                        </div>
                        <span className="text-[10px] font-medium text-ink-muted">
                            {month.label}
                        </span>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-4 border-t border-line-soft px-4 py-2.5 text-[10.5px] font-medium text-ink-muted sm:px-5">
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-primary" aria-hidden="true" />
                    Invoiced
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-success" aria-hidden="true" />
                    Collected
                </span>
            </div>
        </Card>
    );
}
