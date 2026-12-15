import {
    BarChart3,
    Building2,
    Calculator,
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
import { useMemo, useState } from "react";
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
    vehicles: Truck,
    drivers: UserRound,
    reports: BarChart3,
};

function ModuleBlock({
    group,
    selectedKeys,
    onToggle,
    onToggleModule,
    disabled,
}) {
    const Icon = MODULE_ICONS[group.module] ?? KeyRound;
    const permissions = sortPermissions(group.permissions);
    const selectedCount = permissions.filter((permission) =>
        selectedKeys.has(permission.key),
    ).length;
    const allSelected = selectedCount === permissions.length;

    return (
        <div className="rounded-xl border border-line-soft">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-surface-subtle px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                    <span
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-surface text-primary"
                        aria-hidden="true"
                    >
                        <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    <span className="text-[13px] font-semibold text-ink">
                        {moduleLabel(group.module)}
                    </span>
                    <span className="rounded-full bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                        {selectedCount}/{permissions.length}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={() => onToggleModule(group, !allSelected)}
                    disabled={disabled}
                    className="text-[13px] font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-ink-muted disabled:no-underline"
                >
                    {allSelected ? "Clear" : "Select all"}
                </button>
            </div>

            <div className="flex flex-wrap gap-1.5 px-3.5 py-3">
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

    const total = useMemo(
        () => groups.reduce((sum, group) => sum + group.permissions.length, 0),
        [groups],
    );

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
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3">
                <div className="flex items-center gap-2.5">
                    <div className="relative w-[240px] max-w-full">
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
                </div>

                <div className="flex items-center gap-2">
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
                <div className="grid gap-2.5 px-5 py-4">
                    {filteredGroups.map((group) => (
                        <ModuleBlock
                            key={group.module}
                            group={group}
                            selectedKeys={selectedKeys}
                            onToggle={onToggle}
                            onToggleModule={onToggleModule}
                            disabled={disabled}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}