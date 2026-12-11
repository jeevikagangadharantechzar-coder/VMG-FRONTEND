import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import {
    selectSidebarCollapsed,
    toggleSidebar,
} from "../../store/slices/uiSlice";
import { cn } from "../../utils/cn";
import { IconButton } from "../ui/IconButton";
import { SidebarContent } from "./SidebarContent";

export function Sidebar() {
    const dispatch = useDispatch();
    const collapsed = useSelector(selectSidebarCollapsed);

    return (
        <aside
            className={cn(
                "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line-soft bg-surface transition-[width] duration-200 lg:flex",
                collapsed ? "w-[76px]" : "w-[264px]",
            )}
            aria-label="Sidebar"
        >
            <SidebarContent collapsed={collapsed} />

            <div className="absolute -right-3 bottom-20">
                <IconButton
                    label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    onClick={() => dispatch(toggleSidebar())}
                    className="h-6 w-6 rounded-full border-line-soft bg-surface text-ink-muted shadow-card hover:text-primary"
                >
                    {collapsed ? (
                        <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={2} />
                    ) : (
                        <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={2} />
                    )}
                </IconButton>
            </div>
        </aside>
    );
}
