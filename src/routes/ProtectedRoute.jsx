import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { selectAuth, webAccessDenied } from "../store/slices/authSlice";
import { clearStoredAuth } from "../utils/authStorage";
import { canAccessWebPanel } from "../utils/webPanelAccess";

//  Sends unauthenticated visitors to /login and remembers where they were going.
//  The web panel is staff-only: a customer/driver session (stale storage, or a
//  role changed mid-session) is evicted back to /login with an explanation
//  instead of being let in — or bouncing between Guest/Protected routes.
export function ProtectedRoute({ children }) {
    const dispatch = useDispatch();
    const { isAuthenticated, token, user } = useSelector(selectAuth);
    const location = useLocation();

    const isBlockedUser = Boolean(user && !canAccessWebPanel(user));

    useEffect(() => {
        if (!isBlockedUser) return;
        clearStoredAuth();
        dispatch(webAccessDenied());
    }, [dispatch, isBlockedUser]);

    if (!isAuthenticated || !token || isBlockedUser) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: `${location.pathname}${location.search}` }}
            />
        );
    }

    return children;
}
