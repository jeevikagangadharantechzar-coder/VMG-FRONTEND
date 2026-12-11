import { useEffect } from "react";

export function useClickOutside(refs, handler, enabled = true) {
    useEffect(() => {
        if (!enabled) return undefined;

        const targets = (Array.isArray(refs) ? refs : [refs])
            .map((ref) => ref?.current)
            .filter(Boolean);

        const listener = (event) => {
            if (targets.some((element) => element.contains(event.target))) return;
            handler(event);
        };

        document.addEventListener("mousedown", listener);
        document.addEventListener("touchstart", listener);
        return () => {
            document.removeEventListener("mousedown", listener);
            document.removeEventListener("touchstart", listener);
        };
    }, [refs, handler, enabled]);
}
