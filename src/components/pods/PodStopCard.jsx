import { Camera, MapPin } from "lucide-react";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { formatDateTime } from "../../utils/orders";
import { POD_STATUS } from "../../utils/pods";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Pill } from "../ui/Pill";

function Detail({ label, children }) {
    return (
        <div className="min-w-0">
            <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-ink-muted uppercase">{label}</p>
            <p className="m-0 mt-0.5 text-[13px] leading-5 break-words text-ink">{children || "—"}</p>
        </div>
    );
}

/** One drop-off: where it is, its POD photos and details, and the review buttons. */
export function PodStopCard({ stop, canReview, busy, onApprove, onReject, onOpenPhoto }) {
    const status = stop.podStatus ?? "MISSING";
    const meta = POD_STATUS[status] ?? POD_STATUS.MISSING;
    const pod = stop.pod;
    const place = [stop.city, stop.state].filter(Boolean).join(", ");

    return (
        <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="m-0 text-[11px] font-bold tracking-[0.06em] text-primary uppercase">
                        {stop.fullLabel}
                    </p>
                    <h3 className="m-0 mt-0.5 text-[15px] leading-5 font-bold text-ink">
                        {stop.locationName || stop.address}
                    </h3>
                    <p className="m-0 mt-0.5 flex items-center gap-1 text-[12px] text-ink-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                        {stop.locationName ? stop.address : place}
                    </p>
                </div>
                <Pill tone={meta.tone}>{meta.label}</Pill>
            </div>

            {!pod ? (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-line px-4 py-5 text-[13px] text-ink-muted">
                    <Camera className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    {stop.completedAt
                        ? `Unloaded ${formatDateTime(stop.completedAt)}. The driver has not uploaded the POD yet.`
                        : "Not unloaded yet. The driver uploads the POD after unloading here."}
                </div>
            ) : (
                <>
                    <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {pod.photos.map((photo, index) => (
                            <button
                                key={photo.id}
                                type="button"
                                onClick={() => onOpenPhoto(pod.photos, index, stop)}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-line-soft bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                                aria-label={`Open photo ${index + 1} of ${stop.fullLabel}`}
                            >
                                <img
                                    src={resolveAssetUrl(photo.url)}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                />
                            </button>
                        ))}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Detail label="Receiver">{pod.receiverName}</Detail>
                        <Detail label="Uploaded">
                            {formatDateTime(pod.submittedAt)}
                            {pod.attempts > 1 ? ` · try ${pod.attempts}` : ""}
                        </Detail>
                        <Detail label="Unloaded">{stop.completedAt && formatDateTime(stop.completedAt)}</Detail>
                        {pod.note && (
                            <div className="sm:col-span-3">
                                <Detail label="Driver's note">{pod.note}</Detail>
                            </div>
                        )}
                    </div>

                    {status === "REJECTED" && pod.rejectReason && (
                        <p className="m-0 mt-3 rounded-control bg-danger-soft px-3 py-2 text-[12.5px] leading-5 text-danger">
                            Rejected by {pod.reviewedBy?.name ?? "staff"}: {pod.rejectReason}
                        </p>
                    )}
                    {status === "APPROVED" && pod.reviewedBy && (
                        <p className="m-0 mt-3 text-[12px] text-ink-muted">
                            Approved by {pod.reviewedBy.name} · {formatDateTime(pod.reviewedAt)}
                        </p>
                    )}
                </>
            )}

            {canReview && pod && status !== "REJECTED" && (
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line-soft pt-3">
                    <Button variant="danger" size="sm" onClick={() => onReject(stop)} disabled={busy}>
                        Reject
                    </Button>
                    {status === "PENDING" && (
                        <Button size="sm" onClick={() => onApprove(stop)} loading={busy}>
                            Approve
                        </Button>
                    )}
                </div>
            )}
        </Card>
    );
}
