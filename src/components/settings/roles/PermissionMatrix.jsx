import {
    BarChart3,
    Building2,
    Calculator,
    ChevronDown,
    ClipboardCheck,
    ClipboardList,
    KeyRound,
    LayoutDashboard,
    ReceiptText,
    Route,
    Search,
    Settings,
    ShieldCheck,
    Ticket,
    Truck,
    Users,
    UserRound,
    Wallet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../../utils/cn";
import {
    actionLabel,
    moduleLabel,
    sortPermissions,
} from "../../../utils/permissions";
import { LoadingBlock } from "../../ui/LoadingBlock";
import { SearchInput } from "../../ui/SearchInput";
import { OptionChip } from "../shared/OptionChip";

const MODULE_ICONS = {
    dashboard: LayoutDashboard,
    users: Users,
    roles: ShieldCheck,
    permissions: KeyRound,
    settings: Settings,
    customers: Building2,
    bookings: ClipboardList,
    trips: Route,
    pods: ClipboardCheck,
    invoices: ReceiptText,
    payments: Wallet,
    salaries: Calculator,
    tickets: Ticket,
    trucks: Truck,
    drivers: UserRound,
    reports: BarChart3,
};

// Modules are presented in the same areas as the sidebar, so the list reads
// top-to-bottom in one predictable order instead of a two-column card wall.
const MODULE_SECTIONS = [
    {
        id: "operations",
        label: "Operations",
        modules: ["bookings", "trips", "pods", "tickets"],
    },
    {
        id: "finance",
        label: "Finance",
        modules: ["invoices", "payments", "salaries", "reports"],
    },
    {
        id: "master-data",
        label: "Master data",
        modules: ["customers", "drivers", "trucks", "users"],
    },
    {
        id: "system",
        label: "System",
        modules: ["dashboard", "roles", "permissions", "settings"],
    },
];

const SECTION_BY_MODULE = new Map(
    MODULE_SECTIONS.flatMap((section) =>
        section.modules.map((module) => [module, section.id]),
    ),
);

function groupBySection(groups) {
    const sections = MODULE_SECTIONS.map((section) => ({ ...section, groups: [] }));
    const sectionById = new Map(sections.map((section) => [section.id, section]));
    const other = { id: "other", label: "Other", groups: [] };

    groups.forEach((group) => {
        const section =
            sectionById.get(SECTION_BY_MODULE.get(group.module)) ?? other;
        section.groups.push(group);
    });

    return [...sections, other].filter((section) => section.groups.length > 0);
}

function ModuleRow({
    group,
    selectedKeys,
    onToggle,
    onToggleModule,
    disabled,
    open,
    onToggleOpen,
}) {
    const Icon = MODULE_ICONS[group.module] ?? KeyRound;
    const permissions = sortPermissions(group.permissions);
    const selectedPermissions = permissions.filter((permission) =>
        selectedKeys.has(permission.key),
    );
    const selectedCount = selectedPermissions.length;
    const allSelected = selectedCount === permissions.length;
    const selectedLabels = selectedPermissions
        .map((permission) => actionLabel(permission.action))
        .join(" · ");

    return (
        <div>
            <div className="flex items-center gap-1 pr-2.5 transition-colors hover:bg-surface-subtle/70">
                <button
                    type="button"
                    onClick={onToggleOpen}
                    aria-expanded={open}
                    title={open ? "Collapse module" : "Expand module"}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded px-4 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                >
                    <span
                        className={cn(
                            "grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors",
                            selectedCount > 0
                                ? "border border-primary-border bg-primary-soft text-primary"
                                : "border border-line-soft bg-surface-subtle text-ink-muted",
                        )}
                        aria-hidden="true"
                    >
                        <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] leading-5 font-semibold text-ink">
                            {moduleLabel(group.module)}
                        </span>
                        {!open && (
                            <span
                                className="block truncate text-[11.5px] leading-4 text-ink-muted"
                                title={selectedLabels || undefined}
                            >
                                {selectedCount > 0 ? selectedLabels : "No access"}
                            </span>
                        )}
                    </span>
                    <span
                        className={cn(
                            "shrink-0 text-[11px] font-medium tabular-nums",
                            selectedCount > 0 ? "text-primary" : "text-ink-muted/70",
                        )}
                        title={`${selectedCount} of ${permissions.length} granted`}
                    >
                        {selectedCount}/{permissions.length}
                    </span>
                    <ChevronDown
                        className={cn(
                            "h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform",
                            open && "rotate-180",
                        )}
                        strokeWidth={2.2}
                        aria-hidden="true"
                    />
                </button>

                <button
                    type="button"
                    onClick={() => onToggleModule(group, !allSelected)}
                    disabled={disabled}
                    className="shrink-0 rounded px-1 py-0.5 text-[11px] font-semibold text-ink-muted transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:no-underline"
                >
                    {allSelected ? "Clear" : "Select all"}
                </button>
            </div>

            {open && (
                <div className="flex flex-wrap gap-1.5 bg-surface-subtle/60 px-4 pt-2.5 pb-3.5 sm:pl-[3.75rem]">
                    {permissions.map((permission) => (
                        <OptionChip
                            key={permission.key}
                            selected={selectedKeys.has(permission.key)}
                            onClick={() => onToggle(permission.key)}
                            disabled={disabled}
                        >
                            {actionLabel(permission.action)}
                        </OptionChip>
                    ))}
                </div>
            )}
        </div>
    );
}

// Checkbox-matrix grouped by backend permission module

export function PermissionMatrix({
    groups,
    selectedKeys,
    onToggle,
    onToggleModule,
    onSelectAll,
    onClear,
    disabled = false,
    loading = false,
}) {
    const [search, setSearch] = useState("");
    // Snapshot once groups load: modules with a selection start open, the rest
    // collapsed. Afterwards the set only changes via explicit expand/collapse,
    // so toggling chips never makes a row jump open or shut.
    const [openOverrides, setOpenOverrides] = useState(null);
    const openInitialized = useRef(false);

    useEffect(() => {
        if (openInitialized.current || groups.length === 0) return;
        openInitialized.current = true;
        setOpenOverrides(
            new Set(
                groups
                    .filter((group) =>
                        group.permissions.some((permission) =>
                            selectedKeys.has(permission.key),
                        ),
                    )
                    .map((group) => group.module),
            ),
        );
    }, [groups, selectedKeys]);

    const total = useMemo(
        () => groups.reduce((sum, group) => sum + group.permissions.length, 0),
        [groups],
    );

    const isSearching = search.trim().length > 0;
    const selectedPercent = total
        ? Math.round((selectedKeys.size / total) * 100)
        : 0;

    const isModuleOpen = (group) => {
        if (isSearching) return true;
        if (openOverrides) return openOverrides.has(group.module);
        return group.permissions.some((permission) =>
            selectedKeys.has(permission.key),
        );
    };

    const toggleModuleOpen = (group) => {
        setOpenOverrides((current) => {
            const next = new Set(
                current ??
                    groups
                        .filter((item) =>
                            item.permissions.some((permission) =>
                                selectedKeys.has(permission.key),
                            ),
                        )
                        .map((item) => item.module),
            );
            if (next.has(group.module)) next.delete(group.module);
            else next.add(group.module);
            return next;
        });
    };

    const expandAllModules = () =>
        setOpenOverrides(new Set(groups.map((group) => group.module)));
    const collapseAllModules = () => setOpenOverrides(new Set());

    const filteredGroups = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return groups;

        return groups
            .map((group) => ({
                ...group,
                permissions: group.permissions.filter((permission) => {
                    const haystack = [
                        group.module,
                        moduleLabel(group.module),
                        permission.action,
                        actionLabel(permission.action),
                        permission.key,
                    ]
                        .join(" ")
                        .toLowerCase();
                    return haystack.includes(term);
                }),
            }))
            .filter((group) => group.permissions.length > 0);
    }, [groups, search]);

    const sections = useMemo(() => groupBySection(filteredGroups), [filteredGroups]);

    const toolbarButtonClass =
        "rounded px-1 py-0.5 text-[12px] font-semibold text-ink-muted transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:no-underline";

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line-soft px-4 py-2.5">
                <div className="flex items-center gap-3">
                    <div className="relative w-[200px] max-w-full">
                        <SearchInput
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Filter permissions"
                            label="Filter permissions"
                        />
                    </div>
                    <span className="hidden shrink-0 text-[12px] font-medium text-ink-muted tabular-nums sm:inline">
                        {selectedKeys.size} of {total} selected
                    </span>
                    <span
                        className="hidden h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-line-soft md:block"
                        aria-hidden="true"
                    >
                        <span
                            className="block h-full rounded-full bg-primary transition-all"
                            style={{ width: `${selectedPercent}%` }}
                        />
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={expandAllModules}
                        className={toolbarButtonClass}
                    >
                        Expand all
                    </button>
                    <button
                        type="button"
                        onClick={collapseAllModules}
                        className={toolbarButtonClass}
                    >
                        Collapse all
                    </button>
                    <span className="h-3 w-px bg-line-soft" aria-hidden="true" />
                    <button
                        type="button"
                        onClick={onSelectAll}
                        disabled={disabled}
                        className={cn(toolbarButtonClass, "text-primary hover:text-primary")}
                    >
                        Select all
                    </button>
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={disabled}
                        className={cn(toolbarButtonClass, "hover:text-danger")}
                    >
                        Clear
                    </button>
                </div>
            </div>

            {loading ? (
                <LoadingBlock label="Loading permissions…" />
            ) : filteredGroups.length === 0 ? (
                <div className="flex flex-col items-center gap-1 py-10 text-center">
                    <Search
                        className="h-5 w-5 text-ink-muted"
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                    <p className="m-0 text-[13px] font-semibold text-ink">
                        No permissions match “{search}”
                    </p>
                    <p className="m-0 text-[13px] text-ink-muted">
                        Try a module name such as trips, users or reports.
                    </p>
                </div>
            ) : (
                <div className="space-y-4 px-4 py-3.5">
                    {sections.map((section) => (
                        <section key={section.id}>
                            <h3 className="m-0 px-1 pb-1.5 text-[11px] leading-4 font-semibold tracking-[0.08em] text-ink-muted uppercase">
                                {section.label}
                            </h3>
                            <div className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-surface">
                                {section.groups.map((group) => (
                                    <ModuleRow
                                        key={group.module}
                                        group={group}
                                        selectedKeys={selectedKeys}
                                        onToggle={onToggle}
                                        onToggleModule={onToggleModule}
                                        disabled={disabled}
                                        open={isModuleOpen(group)}
                                        onToggleOpen={() => toggleModuleOpen(group)}
                                    />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
