import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";
import { Modal } from "./Modal";

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "danger",
    loading = false,
    children,
}) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={tone === "danger" ? "danger" : "primary"}
                        onClick={onConfirm}
                        loading={loading}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="flex items-start gap-3">
                <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                        tone === "danger"
                            ? "bg-danger-soft text-danger"
                            : "bg-primary-soft text-primary"
                    }`}
                    aria-hidden="true"
                >
                    <AlertTriangle className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0 text-[13px] leading-5 text-ink-soft">
                    {children ?? (
                        <p className="m-0">
                            This action cannot be undone. The record will be removed from the
                            workspace.
                        </p>
                    )}
                </div>
            </div>
        </Modal>
    );
}
