import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { selectAuth } from "../store/slices/authSlice";
import { canAccessWebPanel } from "../utils/webPanelAccess";

// Keeps signed-in staff away from sign-in / forgot-password screens.
// A blocked (customer/driver) session is treated as a guest here so it can
// reach /login instead of being bounced into the panel; ProtectedRoute
// evicts that session for good.
export function GuestRoute({ children }) {
    const { isAuthenticated, token, user } = useSelector(selectAuth);
    if (isAuthenticated && token && canAccessWebPanel(user)) return <Navigate to="/" replace />;
    return children;
}
