import { useSelector } from "react-redux";
import { getVisibleSections } from "../../config/navigation";
import { selectUser } from "../../store/slices/authSlice";
import { useNotifications } from "../../notifications/NotificationsContext.js";
import { selectOrdersTotal } from "../../store/slices/ordersSlice";
import { cn } from "../../utils/cn";
import { BrandLogo } from "./BrandLogo";
import { SidebarSection } from "./SidebarSection";
import { SidebarUser } from "./SidebarUser";

export function SidebarContent({ collapsed = false, onNavigate }) {
    const user = useSelector(selectUser);
    const ordersTotal = useSelector(selectOrdersTotal);
    const { pendingCustomers = 0, dispatchWaiting = 0, inTransit = 0, podReview = 0, unbilledTrips = 0, overdueInvoices = 0 } = useNotifications()?.summary ?? {};

    // Keep the Orders badge in sync with the server-side order total
    // (meta.counts.ALL from the last O1 list fetch; hidden until loaded).
    // Customers badge = registrations waiting for approval (live notification summary).
    // Dispatch badge = trips without a driver's yes yet (the page's first tab).
    // Live tracking badge = trips running now.
    // POD review badge = delivered trips with PODs waiting for review.
    // Billing badge = completed trips not invoiced yet; Invoices badge = overdue invoices.
    const sections = getVisibleSections(user, {
        "/orders": ordersTotal ?? 0,
        "/customers": pendingCustomers,
        "/dispatch": dispatchWaiting,
        "/tracking": inTransit,
        "/pods": podReview,
        "/billing": unbilledTrips,
        "/invoices": overdueInvoices,
    });

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div
                className={cn(
                    "flex h-16 shrink-0 items-center border-b border-line-soft",
                    collapsed ? "justify-center px-2" : "px-4",
                )}
            >
                <BrandLogo compact={collapsed} />
            </div>

            <nav
                className={cn(
                    "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-2",
                    collapsed ? "px-2" : "px-3",
                )}
                aria-label="Dashboard navigation"
            >
                {sections.map((section) => (
                    <SidebarSection
                        key={section.id}
                        section={section}
                        collapsed={collapsed}
                        onNavigate={onNavigate}
                    />
                ))}
            </nav>

            <div className="shrink-0">
                <SidebarUser collapsed={collapsed} />
            </div>
        </div>
    );
}
