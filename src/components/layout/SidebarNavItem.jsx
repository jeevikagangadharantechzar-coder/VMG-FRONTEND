import { NavLink } from "react-router-dom";
import { cn } from "../../utils/cn";

export function SidebarNavItem({ item, collapsed = false, onNavigate }) {
    const Icon = item.icon;

    return (
        <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={({ isActive }) =>
                cn(
                    "group relative flex items-center rounded-lg text-[13px] transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1",
                    collapsed ? "h-10 justify-center px-0" : "gap-2.5 px-2.5 py-2",
                    isActive
                        ? "bg-primary-soft font-semibold text-primary"
                        : "font-medium text-ink-soft hover:bg-surface-muted hover:text-ink",
                )
            }
        >
            {({ isActive }) => (
                <>
                    <Icon
                        className={cn(
                            "h-[17px] w-[17px] shrink-0",
                            isActive ? "text-primary" : "text-ink-muted group-hover:text-ink-soft",
                        )}
                        strokeWidth={isActive ? 2.2 : 1.9}
                        aria-hidden="true"
                    />
                    {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge ? (
                        <span
                            className={cn(
                                "inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                                isActive
                                    ? "bg-primary text-white"
                                    : "bg-primary-soft text-primary",
                            )}
                        >
                            {item.badge}
                        </span>
                    ) : null}
                </>
            )}
        </NavLink>
    );
}