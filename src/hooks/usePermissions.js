import { useSelector } from "react-redux";
import { hasPermission } from "../config/navigation";
import { selectUser } from "../store/slices/authSlice";

export function usePermissions() {
    const user = useSelector(selectUser);
    return { user, can: (permission) => hasPermission(user, permission) };
}