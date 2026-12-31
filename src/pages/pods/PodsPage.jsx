import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { podsApi } from "../../api/podsApi";
import { PodTable } from "../../components/pods/PodTable";
import { PodTabs } from "../../components/pods/PodTabs";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { usePermissions } from "../../hooks/usePermissions";
import { useNotifications } from "../../notifications/NotificationsContext.js";
import { POD_TAB_HINTS, podErrorMessage } from "../../utils/pods";

const PAGE_SIZE = 25;

export function PodsPage() {
    const navigate = useNavigate();
    const { can } = usePermissions();
    const canVerify = can("pods.verify");
    // A new POD upload arrives as a notification: reload the list with it.
    const notifications = useNotifications();
    const podReview = notifications?.summary?.podReview;

    const [tab, setTab] = useState("review");
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search.trim());
    const [page, setPage] = useState(1);
    const [result, setResult] = useState({ items: [], meta: null });
    const [loadError, setLoadError] = useState("");
    const [retryKey, setRetryKey] = useState(0);
    // Loading is derived from the last finished request, so the effect
    // never sets state synchronously; later reloads keep the rows on screen.
    const [loadedKey, setLoadedKey] = useState(null);
    const requestKey = `${tab}|${debouncedSearch}|${page}|${retryKey}|${podReview ?? ""}`;
    const loading = loadedKey === null;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const next = await podsApi.list({
                    tab,
                    search: debouncedSearch,
                    page,
                    limit: PAGE_SIZE,
                });
                if (cancelled) return;
                setResult(next);
                setLoadError("");
            } catch (error) {
                if (!cancelled) setLoadError(podErrorMessage(error, "Could not load the PODs."));
            } finally {
                if (!cancelled) setLoadedKey(requestKey);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [tab, debouncedSearch, page, retryKey, podReview, requestKey]);

    const changeTab = (next) => {
        setTab(next);
        setPage(1);
    };

    const counts = result.meta?.counts ?? {};
    const totalPages = result.meta?.totalPages ?? 1;

    return (
        <div>
            <PageHeader
                eyebrow="Operations"
                title="POD review"
                description="Drivers upload proof of delivery (photos of the signed DO and goods) for each drop-off. Approve each POD, or reject it with a reason so the driver uploads it again. When every drop-off is approved, the trip is completed."
            />

            <PodTabs activeTab={tab} counts={counts} onChange={changeTab} />

            <div className="mt-4 flex flex-col gap-3">
                {!loading && loadError && (
                    <div className="flex flex-wrap items-center gap-3">
                        <Alert type="error" className="min-w-0 flex-1">
                            {loadError}
                        </Alert>
                        <Button variant="secondary" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
                            Retry
                        </Button>
                    </div>
                )}

                <Card className="overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted">{POD_TAB_HINTS[tab]}</p>
                        <SearchInput
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search trip, truck or place"
                            label="Search PODs"
                            className="w-full sm:w-[260px]"
                        />
                    </div>

                    {loading ? (
                        <p className="m-0 px-4 py-10 text-center text-[13px] text-ink-muted" aria-live="polite">
                            Loading PODs…
                        </p>
                    ) : (
                        <PodTable
                            trips={result.items}
                            canVerify={canVerify}
                            onOpen={(trip) => navigate(`/pods/${trip.id}`)}
                        />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3">
                        <p className="m-0 text-[12px] text-ink-muted" aria-live="polite">
                            {result.meta ? `${result.meta.total} trip${result.meta.total === 1 ? "" : "s"}` : ""}
                        </p>
                        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default PodsPage;
