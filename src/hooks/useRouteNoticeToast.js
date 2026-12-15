import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

/**
 * Shows a one-shot Sonner toast for a notice handed over via
 * `navigate(path, { state: { notice, noticeTone } })` (e.g. after creating
 * or editing a customer), then clears the history state so a refresh or
 * back navigation does not show it again.
 */
export function useRouteNoticeToast() {
    const location = useLocation();
    const navigate = useNavigate();
    const shownForRef = useRef(null);

    const notice = location.state?.notice;
    const tone = location.state?.noticeTone ?? "success";

    useEffect(() => {
        if (!notice) return;
        const noticeKey = `${location.key}:${notice}`;
        if (shownForRef.current === noticeKey) return;
        shownForRef.current = noticeKey;

        if (tone === "error") toast.error(notice);
        else if (tone === "warning") toast.warning(notice);
        else if (tone === "info") toast.info(notice);
        else toast.success(notice);

        navigate(`${location.pathname}${location.search}`, {
            replace: true,
            state: {},
        });
    }, [
        notice,
        tone,
        location.key,
        location.pathname,
        location.search,
        navigate,
    ]);
}
