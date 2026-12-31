import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useEffect } from "react";
import { resolveAssetUrl } from "../../utils/assetUrl";
import { Modal } from "../ui/Modal";

/** Full-size POD photo with previous / next (also the arrow keys). */
export function PodPhotoViewer({ viewer, onChange, onClose }) {
    const photos = viewer?.photos ?? [];
    const index = viewer?.index ?? 0;
    const photo = photos[index];
    const count = photos.length;

    useEffect(() => {
        if (!viewer || count < 2) return undefined;
        const handleKey = (event) => {
            if (event.key === "ArrowRight") onChange((index + 1) % count);
            if (event.key === "ArrowLeft") onChange((index - 1 + count) % count);
        };
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [viewer, index, count, onChange]);

    if (!photo) return null;
    const url = resolveAssetUrl(photo.url);

    const navButton =
        "absolute top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-ink shadow transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25";

    return (
        <Modal
            open
            onClose={onClose}
            size="xl"
            title={viewer.title}
            description={`Photo ${index + 1} of ${count}`}
        >
            <div className="relative flex min-h-[300px] items-center justify-center rounded-xl bg-surface-muted">
                <img
                    src={url}
                    alt={`${viewer.title}, photo ${index + 1}`}
                    className="max-h-[70vh] w-auto max-w-full rounded-control object-contain"
                />
                {count > 1 && (
                    <>
                        <button
                            type="button"
                            className={`${navButton} left-3`}
                            onClick={() => onChange((index - 1 + count) % count)}
                            aria-label="Previous photo"
                        >
                            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                            type="button"
                            className={`${navButton} right-3`}
                            onClick={() => onChange((index + 1) % count)}
                            aria-label="Next photo"
                        >
                            <ChevronRight className="h-4 w-4" strokeWidth={2} />
                        </button>
                    </>
                )}
            </div>
            <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary hover:underline"
            >
                Open original <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
            </a>
        </Modal>
    );
}
