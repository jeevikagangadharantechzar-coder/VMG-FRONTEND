import { createContext, useContext } from "react";

export const NotificationsContext = createContext(null);

/** Backend notification -> frontend route (backend /bookings/:id is /orders/:id here). */
export function notificationRoute(notification) {
    const data = notification?.data ?? {};
    if (notification?.type === "CUSTOMER_REGISTRATION_PENDING" && data.customerId) {
        return `/customers/approvals/${data.customerId}`;
    }
    if (data.bookingId) return `/orders/${data.bookingId}`;
    if (data.customerId) return `/customers/${data.customerId}`;
    return "/";
}

export function useNotifications() {
    return useContext(NotificationsContext);
}
