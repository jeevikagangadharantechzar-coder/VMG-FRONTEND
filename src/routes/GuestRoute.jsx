import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { selectAuth } from "../store/slices/authSlice";

// Keeps signed-in users away from sign-in / forgot-password screens. 
export function GuestRoute({ children }) {
    const { isAuthenticated, token } = useSelector(selectAuth);
    if (isAuthenticated && token) return <Navigate to="/" replace />;
    return children;
}
