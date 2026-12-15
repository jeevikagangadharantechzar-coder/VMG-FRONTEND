import { CheckCircle2, Info } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";

const COPY = {
    approve: {
        title: "Approve this customer?",
        description: "The customer ID is assigned and booking access is unlocked.",
        confirmLabel: "Approve customer",
        variant: "primary",
    },
    changes: {
        title: "Request changes",
        description: "Tell the customer what needs to be updated before approval.",
        confirmLabel: "Send request",
        variant: "primary",
    },
    reject: {
        title: "Reject this registration",
        description: "The customer will be notified with the reason below.",
        confirmLabel: "Reject customer",
        variant: "danger",
    },
};

const REASON_PLACEHOLDERS = {
    changes:
        "For example: the company registration number does not match the uploaded SSM document.",
    reject:
        "For example: the business could not be verified or the delivery address is out of our service area.",
};

/** Approve, request-changes and reject confirmation flow for a pending customer. */
export function ApprovalDecisionDialog({
    action,
    customerName,
    customerId,
    onClose,
    onConfirm,
}) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");

    if (!action) return null;

    const copy = COPY[action];
    const needsReason = action !== "approve";

    const handleConfirm = () => {
        if (needsReason && !reason.trim()) {
            setError(
                action === "reject"
                    ? "Enter a reason so the customer knows why the registration was rejected."
                    : "Describe the changes the customer needs to make.",
            );
            return;
        }
        onConfirm(reason.trim());
    };

    return (
        <Modal
            open
            onClose={onClose}
            title={copy.title}
            description={copy.description}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant={copy.variant} onClick={handleConfirm}>
                        {copy.confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3 rounded-xl border border-line-soft bg-surface-subtle px-4 py-3.5">
                    {action === "approve" ? (
                        <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-success"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    ) : (
                        <Info
                            className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    )}
                    <div className="min-w-0 text-[13px] leading-5 text-ink-soft">
                        <p className="m-0 font-semibold text-ink">
                            {customerName}
                        </p>
                        <p className="m-0 mt-0.5 text-ink-muted">
                            {action === "approve"
                                ? `Customer ID ${customerId} will be assigned on approval.`
                                : "The registration stays pending until the customer responds."}
                        </p>
                    </div>
                </div>

                {needsReason && (
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="approval-reason"
                            className="text-[13px] leading-[18px] font-semibold text-ink-soft"
                        >
                            {action === "reject"
                                ? "Reason for rejection"
                                : "What should the customer change?"}
                        </label>
                        <textarea
                            id="approval-reason"
                            value={reason}
                            onChange={(event) => {
                                setReason(event.target.value);
                                setError("");
                            }}
                            rows={4}
                            maxLength={500}
                            placeholder={REASON_PLACEHOLDERS[action]}
                            aria-invalid={error ? "true" : undefined}
                            aria-describedby={
                                error ? "approval-reason-error" : undefined
                            }
                            className={`w-full resize-none rounded-control border bg-surface px-3 py-2.5 text-[14px] leading-5 text-ink placeholder:text-ink-muted/70 focus:ring-2 focus:outline-none ${
                                error
                                    ? "border-danger focus:border-danger focus:ring-danger/15"
                                    : "border-line focus:border-primary focus:ring-primary/15"
                            }`}
                        />
                        <div className="flex items-start justify-between gap-3">
                            {error ? (
                                <p
                                    id="approval-reason-error"
                                    className="m-0 text-[12px] leading-4 text-danger"
                                    role="alert"
                                >
                                    {error}
                                </p>
                            ) : (
                                <span />
                            )}
                            <span className="shrink-0 text-[11px] text-ink-muted">
                                {reason.length}/500
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
