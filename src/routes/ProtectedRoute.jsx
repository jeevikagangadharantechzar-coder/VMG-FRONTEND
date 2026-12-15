import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { selectAuth } from "../store/slices/authSlice";

//  Sends unauthenticated visitors to /login and remembers where they were going.
export function ProtectedRoute({ children }) {
    const { isAuthenticated, token } = useSelector(selectAuth);
    const location = useLocation();

    if (!isAuthenticated || !token) {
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
