import { LoadingBlock } from "../../ui/LoadingBlock";
import { SettingsCard } from "./SettingsCard";

const HIDDEN_ROLES = new Set(["Super Admin", "Driver", "Customer"]);

/** Compact list of the roles and what each one can access. */
export function RolePermissionsCard({ roles, loading, error }) {
    const visible = roles
        .filter(
            (role) =>
                !HIDDEN_ROLES.has(role.name) &&
                Boolean(role.description) &&
                !/^test/i.test(role.name),
        )
        .slice(0, 4);

    return (
        <SettingsCard title="Role permissions">
            {loading ? (
                <LoadingBlock label="Loading rolesâ€¦" />
            ) : error ? (
                <p className="m-0 text-[13px] text-danger">{error}</p>
            ) : visible.length === 0 ? (
                <p className="m-0 text-[13px] text-ink-muted">No roles configured yet.</p>
            ) : (
                <ul className="m-0 flex list-none flex-col gap-4 p-0">
                    {visible.map((role) => (
                        <li key={role.id}>
                            <p className="m-0 text-[13px] leading-5 font-semibold text-ink">
                                {role.name}
                            </p>
                            <p className="m-0 text-[13px] leading-5 text-ink-muted">
                                {role.description}
                            </p>
                        </li>
                    ))}
                </ul>
            )}
        </SettingsCard>
    );
}
