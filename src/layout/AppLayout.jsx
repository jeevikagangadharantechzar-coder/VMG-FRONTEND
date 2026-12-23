import { Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { MobileSidebar } from "../components/layout/MobileSidebar";
import { Sidebar } from "../components/layout/Sidebar";
import { Topbar } from "../components/layout/Topbar";
import { NotificationsProvider } from "../notifications/NotificationsProvider";
import { selectSidebarCollapsed } from "../store/slices/uiSlice";
import { cn } from "../utils/cn";

export function AppLayout() {
    const collapsed = useSelector(selectSidebarCollapsed);

    return (
        <NotificationsProvider>
            <div className="min-h-screen bg-surface-subtle text-ink">
                <Sidebar />
                <MobileSidebar />

                <div
                    className={cn(
                        "flex min-h-screen flex-col transition-[padding] duration-200",
                        collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]",
                    )}
                >
                    <Topbar />

                    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
                        <div className="w-full">
                            {/* <div className="mx-auto w-full max-w-[1400px]"> */}
                            <Outlet />
                        </div>
                    </main>

                    <footer className="px-4 pb-5 sm:px-6 lg:px-8">
                        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3 text-[11px] text-ink-muted">
                            <span>© {new Date().getFullYear()} VMG Transport</span>
                            <span>Fleet operations console</span>
                        </div>
                    </footer>
                </div>
            </div>
        </NotificationsProvider>
    );
}