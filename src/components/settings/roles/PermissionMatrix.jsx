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

function ModuleBlock({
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
        <div className="overflow-hidden rounded-lg border border-line-soft bg-surface">
            <div
                className={`flex items-center justify-between gap-2 bg-surface-subtle px-3 py-2 ${
                    open || selectedCount > 0 ? "border-b border-line-soft" : ""
                }`}
            >
                <button
                    type="button"
                    onClick={onToggleOpen}
                    aria-expanded={open}
                    title={open ? "Collapse module" : "Expand module"}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
                >
                    <span
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface text-primary"
                        aria-hidden="true"
                    >
                        <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    <span className="truncate text-[13px] font-semibold text-ink">
                        {moduleLabel(group.module)}
                    </span>
                    <span className="shrink-0 rounded-full bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                        {selectedCount}/{permissions.length}
                    </span>
                    <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform ${
                            open ? "rotate-180" : ""
                        }`}
                        strokeWidth={2.2}
                        aria-hidden="true"
                    />
                </button>

                <button
                    type="button"
                    onClick={() => onToggleModule(group, !allSelected)}
                    disabled={disabled}
                    className="shrink-0 text-[12px] font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
                >
                    {allSelected ? "Clear" : "Select all"}
                </button>
            </div>

            {open ? (
                <div className="flex flex-wrap gap-1.5 px-3 py-2.5">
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
            ) : selectedCount > 0 ? (
                <p
                    className="m-0 truncate px-3 py-1.5 text-[11px] leading-4 text-ink-muted"
                    title={selectedLabels}
                >
                    {selectedLabels}
                </p>
            ) : null}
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
    // so toggling chips never makes a card jump open or shut.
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

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line-soft px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                    <div className="relative w-[220px] max-w-full">
                        <SearchInput
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Filter permissions"
                            label="Filter permissions"
                        />
                    </div>
                    <span className="hidden shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary sm:inline-flex">
                        {selectedKeys.size} of {total} selected
                    </span>
                    <span
                        className="hidden h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-line-soft md:block"
                        aria-hidden="true"
                    >
                        <span
                            className="block h-full rounded-full bg-primary transition-all"
                            style={{ width: `${selectedPercent}%` }}
                        />
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={expandAllModules}
                        className="text-[13px] font-semibold text-ink-muted hover:text-ink hover:underline"
                    >
                        Expand all
                    </button>
                    <span className="h-3 w-px bg-line-soft" aria-hidden="true" />
                    <button
                        type="button"
                        onClick={collapseAllModules}
                        className="text-[13px] font-semibold text-ink-muted hover:text-ink hover:underline"
                    >
                        Collapse all
                    </button>
                    <span className="h-3 w-px bg-line-soft" aria-hidden="true" />
                    <button
                        type="button"
                        onClick={onSelectAll}
                        disabled={disabled}
                        className="text-[13px] font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
                    >
                        Select all
                    </button>
                    <span className="h-3 w-px bg-line-soft" aria-hidden="true" />
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={disabled}
                        className="text-[13px] font-semibold text-ink-muted hover:text-danger hover:underline disabled:cursor-not-allowed disabled:no-underline"
                    >
                        Clear
                    </button>
                </div>
            </div>

            {loading ? (
                <LoadingBlock label="Loading permissionsâ€¦" />
            ) : filteredGroups.length === 0 ? (
                <div className="flex flex-col items-center gap-1 py-10 text-center">
                    <Search
                        className="h-5 w-5 text-ink-muted"
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                    <p className="m-0 text-[13px] font-semibold text-ink">
                        No permissions match â€œ{search}â€
                    </p>
                    <p className="m-0 text-[13px] text-ink-muted">
                        Try a module name such as trips, users or reports.
                    </p>
                </div>
            ) : (
                <div className="grid items-start gap-2.5 px-4 py-3 sm:grid-cols-2">
                    {filteredGroups.map((group) => (
                        <ModuleBlock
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
            )}
        </div>
    );
}