import { formatDay, formatMoney } from "../../utils/billing";

function Row({ label, value, strong }) {
    return (
        <div className={`flex justify-between gap-6 py-1 text-[13px] ${strong ? "font-bold text-ink" : "text-ink-soft"}`}>
            <span>{label}</span>
            <span className="whitespace-nowrap">{value}</span>
        </div>
    );
}

/** The invoice as the customer sees it; also what is printed (Print / Save as PDF). */
export function InvoiceDocument({ invoice }) {
    const { issuer = {}, billTo, currency } = invoice;
    const draft = invoice.status === "DRAFT";
    const money = (value) => formatMoney(value, currency);

    return (
        <article className="print-area rounded-xl border border-line-soft bg-surface p-5 shadow-card sm:p-8">
            <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line-soft pb-5">
                <div>
                    <p className="m-0 text-[20px] font-bold text-ink">{issuer.name}</p>
                    {[issuer.email, issuer.phone].filter(Boolean).map((line) => (
                        <p key={line} className="m-0 text-[12.5px] text-ink-muted">{line}</p>
                    ))}
                </div>
                <div className="text-right">
                    <p className="m-0 text-[22px] font-bold tracking-[0.04em] text-primary uppercase">
                        {draft ? "Draft invoice" : invoice.status === "VOID" ? "Invoice (void)" : "Invoice"}
                    </p>
                    <p className="m-0 mt-1 text-[13px] font-semibold text-ink">{invoice.invoiceNo ?? "Number given when issued"}</p>
                    <p className="m-0 text-[12.5px] text-ink-muted">Date: {formatDay(invoice.issueDate)}</p>
                    <p className="m-0 text-[12.5px] text-ink-muted">
                        Due: {invoice.dueDate ? formatDay(invoice.dueDate) : invoice.creditTermsDays ? `${invoice.creditTermsDays} days after issue` : "On issue"}
                    </p>
                </div>
            </header>

            <section className="grid gap-4 border-b border-line-soft py-5 sm:grid-cols-2">
                <div>
                    <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Bill to</p>
                    <p className="m-0 mt-1 text-[14px] font-bold text-ink">{billTo?.name ?? invoice.customer?.displayName}</p>
                    {billTo ? (
                        <>
                            {billTo.attention && <p className="m-0 text-[12.5px] text-ink-soft">Attn: {billTo.attention}</p>}
                            {billTo.addressLines?.map((line) => (
                                <p key={line} className="m-0 text-[12.5px] text-ink-soft">{line}</p>
                            ))}
                            {billTo.email && <p className="m-0 text-[12.5px] text-ink-soft">{billTo.email}</p>}
                        </>
                    ) : (
                        <p className="m-0 text-[12px] text-ink-muted">The customer's address is added when the invoice is issued.</p>
                    )}
                </div>
                {billTo && (
                    <div className="sm:text-right">
                        {[
                            ["Customer ID", billTo.customerCode],
                            ["Company reg.", billTo.companyRegistration],
                            ["SST no.", billTo.sstNumber],
                            ["TIN", billTo.tinNumber],
                        ]
                            .filter(([, value]) => value)
                            .map(([label, value]) => (
                                <p key={label} className="m-0 text-[12.5px] text-ink-soft">
                                    {label}: <span className="font-semibold text-ink">{value}</span>
                                </p>
                            ))}
                    </div>
                )}
            </section>

            <table className="mt-4 w-full border-collapse text-left">
                <thead>
                    <tr className="border-b border-line-soft">
                        <th className="py-2 pr-3 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">#</th>
                        <th className="py-2 pr-3 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Description</th>
                        <th className="py-2 text-right text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {invoice.items.map((item, index) => (
                        <tr key={item.id} className="border-b border-line-soft align-top">
                            <td className="py-2.5 pr-3 text-[12.5px] text-ink-muted">{index + 1}</td>
                            <td className="py-2.5 pr-3 text-[13px] text-ink">{item.description}</td>
                            <td className={`py-2.5 text-right text-[13px] whitespace-nowrap ${item.amount < 0 ? "text-success" : "text-ink"}`}>
                                {money(item.amount)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-4 flex flex-col items-end">
                <div className="w-full max-w-[300px]">
                    <Row label="Subtotal" value={money(invoice.subtotal)} />
                    <Row label={invoice.taxRate ? `Service tax (${invoice.taxRate}%)` : "Service tax"} value={invoice.taxRate ? money(invoice.taxAmount) : "Exempted"} />
                    <div className="my-1 border-t border-line-soft" />
                    <Row label="Total" value={money(invoice.total)} strong />
                    {invoice.amountPaid > 0 && <Row label="Paid" value={`− ${money(invoice.amountPaid)}`} />}
                    {!draft && invoice.status !== "VOID" && <Row label="Balance due" value={money(invoice.balance)} strong />}
                </div>
            </div>

            {(invoice.notes || issuer.bankDetails) && (
                <footer className="mt-6 grid gap-3 border-t border-line-soft pt-4 sm:grid-cols-2">
                    {invoice.notes && (
                        <div>
                            <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Notes</p>
                            <p className="m-0 mt-1 text-[12.5px] whitespace-pre-line text-ink-soft">{invoice.notes}</p>
                        </div>
                    )}
                    {issuer.bankDetails && (
                        <div>
                            <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">Payment to</p>
                            <p className="m-0 mt-1 text-[12.5px] whitespace-pre-line text-ink-soft">{issuer.bankDetails}</p>
                        </div>
                    )}
                </footer>
            )}
        </article>
    );
}
