import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { hasPermission } from "../config/navigation";
import { selectUser } from "../store/slices/authSlice";

//  Route-level permission guard

export function PermissionRoute({ permission, children }) {
    const user = useSelector(selectUser);

    if (!hasPermission(user, permission)) {
        return <Navigate to="/" replace />;
    }

    return children;
}
