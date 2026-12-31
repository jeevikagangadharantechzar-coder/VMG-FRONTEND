import { useState } from "react";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

const QUICK_REASONS = [
    "Photo is blurry",
    "DO is not signed",
    "Wrong document",
    "Goods not visible",
];

/** Reject one drop-off's POD with a reason (min 3 characters) the driver will see. */
export function PodRejectDialog({ stop, sending, onClose, onReject }) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");

    if (!stop) return null;

    const submit = () => {
        const text = reason.trim();
        if (text.length < 3) {
            setError("Tell the driver why (at least 3 characters).");
            return;
        }
        onReject(text);
    };

    return (
        <Modal
            open
            onClose={sending ? () => {} : onClose}
            title="Reject POD"
            description={`${stop.fullLabel} · ${stop.locationName || stop.address}`}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={sending}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={submit} loading={sending}>
                        Reject POD
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-3">
                <p className="m-0 text-[13px] leading-5 text-ink-soft">
                    The driver gets a notification with your reason and uploads the POD again.
                </p>

                <div className="flex flex-wrap gap-1.5">
                    {QUICK_REASONS.map((text) => (
                        <button
                            key={text}
                            type="button"
                            onClick={() => {
                                setReason(text);
                                setError("");
                            }}
                            className="rounded-full border border-line-soft bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-soft transition-colors hover:border-primary-border hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                        >
                            {text}
                        </button>
                    ))}
                </div>

                <div className="flex flex-col gap-1.5">
                    <label htmlFor="pod-reject-reason" className="text-[13px] leading-[18px] font-semibold text-ink-soft">
                        Reason for rejection
                    </label>
                    <textarea
                        id="pod-reject-reason"
                        value={reason}
                        onChange={(event) => {
                            setReason(event.target.value);
                            setError("");
                        }}
                        rows={4}
                        maxLength={500}
                        placeholder="e.g. The DO photo is blurry, please take it again"
                        aria-invalid={error ? "true" : undefined}
                        aria-describedby={error ? "pod-reject-reason-error" : undefined}
                        className={`w-full resize-none rounded-control border bg-surface px-3 py-2.5 text-[14px] leading-5 text-ink placeholder:text-ink-muted/70 focus:ring-2 focus:outline-none ${
                            error
                                ? "border-danger focus:border-danger focus:ring-danger/15"
                                : "border-line focus:border-primary focus:ring-primary/15"
                        }`}
                    />
                    {error && (
                        <p id="pod-reject-reason-error" className="m-0 text-[12px] text-danger">
                            {error}
                        </p>
                    )}
                </div>
            </div>
        </Modal>
    );
}
