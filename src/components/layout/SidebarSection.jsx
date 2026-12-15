import { cn } from "../../utils/cn";
import { SidebarNavItem } from "./SidebarNavItem";

export function SidebarSection({ section, collapsed = false, onNavigate }) {
    return (
        <div className="flex flex-col gap-0.5">
            {collapsed ? (
                <div className="mx-auto my-2 h-px w-6 bg-line-soft" aria-hidden="true" />
            ) : (
                <p className="m-0 px-2.5 pt-3 pb-1 text-[9.5px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                    {section.label}
                </p>
            )}

            <div className={cn("flex flex-col gap-0.5", collapsed && "items-stretch")}>
                {section.items.map((item) => (
                    <SidebarNavItem
                        key={item.to}
                        item={item}
                        collapsed={collapsed}
                        onNavigate={onNavigate}
                    />
                ))}
            </div>
        </div>
    );
}