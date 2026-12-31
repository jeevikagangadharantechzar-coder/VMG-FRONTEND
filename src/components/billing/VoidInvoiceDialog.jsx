import { useState } from "react";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

/** Void an issued invoice with a reason. It keeps its number; its trips can be invoiced again. */
export function VoidInvoiceDialog({ invoice, saving, onClose, onVoid }) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");

    const submit = () => {
        if (reason.trim().length < 3) return setError("Give a reason (at least 3 characters).");
        onVoid(reason.trim());
    };

    return (
        <Modal
            open
            onClose={saving ? () => {} : onClose}
            title={`Void ${invoice.invoiceNo}?`}
            description="The number stays used. Its trips go back to Trips to invoice."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={submit} loading={saving}>
                        Void invoice
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-1.5">
                <label htmlFor="void-reason" className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                    Reason
                </label>
                <textarea
                    id="void-reason"
                    value={reason}
                    onChange={(event) => {
                        setReason(event.target.value);
                        setError("");
                    }}
                    rows={3}
                    maxLength={500}
                    placeholder="e.g. Wrong toll amount, will re-issue"
                    aria-invalid={error ? "true" : undefined}
                    className={`w-full resize-none rounded-control border bg-surface px-3 py-2.5 text-[14px] leading-5 text-ink placeholder:text-ink-muted/70 focus:ring-2 focus:outline-none ${
                        error ? "border-danger focus:ring-danger/15" : "border-line focus:border-primary focus:ring-primary/15"
                    }`}
                />
                {error && <p className="m-0 text-[12px] text-danger">{error}</p>}
            </div>
        </Modal>
    );
}
