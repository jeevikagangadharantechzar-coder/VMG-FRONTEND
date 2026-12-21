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
    const pendingCustomers = useNotifications()?.summary?.pendingCustomers ?? 0;

    // Keep the Orders badge in sync with the server-side order total
    // (meta.counts.ALL from the last O1 list fetch; hidden until loaded).
    // Customers badge = registrations waiting for approval (live notification summary).
    const sections = getVisibleSections(user, {
        "/orders": ordersTotal ?? 0,
        "/customers": pendingCustomers,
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
