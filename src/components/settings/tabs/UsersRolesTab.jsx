import { UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { usersApi } from "../../../api/usersApi";
import { rolesApi } from "../../../api/rolesApi";
import { usePermissions } from "../../../hooks/usePermissions";
import { selectUser } from "../../../store/slices/authSlice";
import { getSetting, toNumber } from "../../../utils/settings";
import { Alert } from "../../ui/Alert";
import { Button } from "../../ui/Button";
import { LoadingBlock } from "../../ui/LoadingBlock";
import { Pagination } from "../../ui/Pagination";
import { BusinessRulesCard } from "../cards/BusinessRulesCard";
import { PasswordPolicyCard } from "../cards/PasswordPolicyCard";
import { RolePermissionsCard } from "../cards/RolePermissionsCard";
import { SettingsCard } from "../cards/SettingsCard";
import { UserFormModal } from "../users/UserFormModal";
import { UsersTable } from "../users/UsersTable";

const PAGE_SIZE = 8;

function toBusinessForm(settings) {
    return {
        driverRejectWindowHours: String(
            getSetting(settings, "trip.driver_reject_window_hours", 3),
        ),
        podReminderHours: String(
            getSetting(settings, "pod.reminder_interval_hours", 2),
        ),
        requireRejectReason: Boolean(
            getSetting(settings, "trip.require_reject_reason", true),
        ),
        pauseWhilePending: Boolean(
            getSetting(settings, "pod.block_assignment_when_pending", true),
        ),
        timestampedPhotos: Boolean(
            getSetting(settings, "pod.timestamped_photos", true),
        ),
        podPdfClarity: Boolean(getSetting(settings, "pod.pdf_clarity", true)),
        billOnlyCompleted: Boolean(
            getSetting(settings, "billing.only_completed_trips", true),
        ),
    };
}

export function UsersRolesTab({ settings, settingsLoading, onSaveSettings }) {
    const currentUser = useSelector(selectUser);
    const { can } = usePermissions();
    const canViewUsers = can("users.view");
    const canCreateUser = can("users.create");
    const canUpdateUser = can("users.update");
    const canViewRoles = can("roles.view");
    const canUpdateSettings = can("settings.update");

    const [users, setUsers] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [usersError, setUsersError] = useState("");

    const [roles, setRoles] = useState([]);
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [rolesError, setRolesError] = useState("");

    const [page, setPage] = useState(1);

    const [rules, setRules] = useState(() => toBusinessForm(settings));
    const [savingRules, setSavingRules] = useState(false);
    const [rulesError, setRulesError] = useState("");

    const [userModal, setUserModal] = useState({
        open: false,
        mode: "create",
        user: null,
    });
    const [refreshKey, setRefreshKey] = useState(0);

    const refresh = () => setRefreshKey((current) => current + 1);

    useEffect(() => {
        if (!canViewRoles) return undefined;

        let active = true;
        rolesApi.listRoles({ limit: 100 })
            .then(({ items }) => {
                if (!active) return;
                setRoles(items);
                setRolesError("");
            })
            .catch((requestError) => {
                if (active) {
                    setRolesError(requestError.message || "Unable to load roles.");
                }
            })
            .finally(() => {
                if (active) setLoadingRoles(false);
            });

        return () => {
            active = false;
        };
    }, [canViewRoles, refreshKey]);

    useEffect(() => {
        if (!canViewUsers) return undefined;

        let active = true;
        usersApi.listUsers({ page, limit: PAGE_SIZE })
            .then(({ items, meta: pageMeta }) => {
                if (!active) return;
                setUsers(items);
                setMeta(pageMeta);
                setUsersError("");
                if (
                    pageMeta &&
                    pageMeta.totalPages > 0 &&
                    page > pageMeta.totalPages
                ) {
                    setPage(pageMeta.totalPages);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setUsersError(requestError.message || "Unable to load team members.");
                }
            })
            .finally(() => {
                if (active) setLoadingUsers(false);
            });

        return () => {
            active = false;
        };
    }, [canViewUsers, page, refreshKey]);

    const updateRules = (name, value) => {
        setRules((current) => ({ ...current, [name]: value }));
        setRulesError("");
    };

    const handleSaveRules = async (event) => {
        event.preventDefault();

        const rejectWindow = toNumber(rules.driverRejectWindowHours, -1);
        const reminder = toNumber(rules.podReminderHours, -1);

        if (rejectWindow < 0 || rejectWindow > 72) {
            setRulesError("Driver reject window must be between 0 and 72 hours.");
            return;
        }
        if (reminder < 1 || reminder > 720) {
            setRulesError("POD reminder interval must be between 1 and 720 hours.");
            return;
        }

        setSavingRules(true);
        setRulesError("");
        try {
            await onSaveSettings({
                "trip.driver_reject_window_hours": rejectWindow,
                "pod.reminder_interval_hours": reminder,
                "trip.require_reject_reason": rules.requireRejectReason,
                "pod.block_assignment_when_pending": rules.pauseWhilePending,
                "pod.timestamped_photos": rules.timestampedPhotos,
                "pod.pdf_clarity": rules.podPdfClarity,
                "billing.only_completed_trips": rules.billOnlyCompleted,
            });
            toast.success("Settings saved.");
        } catch (requestError) {
            setRulesError(requestError.message || "Unable to save the business rules.");
        } finally {
            setSavingRules(false);
        }
    };

    const handleUserSaved = (_user, message) => {
        toast.success(message);
        refresh();
    };

    const total = meta?.total ?? users.length;
    const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, total);
    const totalPages = Math.max(meta?.totalPages ?? 1, 1);

    const rolesForModal = useMemo(() => roles, [roles]);

    return (
        <div className="flex flex-col gap-4">
            <form id="settings-form" onSubmit={handleSaveRules}>
                <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
                    {/* 1. Users */}
                    {canViewUsers ? (
                        <SettingsCard
                            title="Users"
                            actions={
                                canCreateUser ? (
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        onClick={() =>
                                            setUserModal({
                                                open: true,
                                                mode: "create",
                                                user: null,
                                            })
                                        }
                                    >
                                        <UserPlus
                                            className="h-3.5 w-3.5"
                                            strokeWidth={2.2}
                                        />
                                        Invite user
                                    </Button>
                                ) : null
                            }
                            bodyClassName="p-0"
                        >
                            {usersError && (
                                <div className="px-5 pt-3">
                                    <Alert type="error">{usersError}</Alert>
                                </div>
                            )}

                            {loadingUsers ? (
                                <LoadingBlock label="Loading team membersâ€¦" />
                            ) : (
                                <UsersTable
                                    users={users}
                                    currentUserId={currentUser?.id}
                                    onEdit={
                                        canUpdateUser
                                            ? (user) =>
                                                setUserModal({
                                                    open: true,
                                                    mode: "edit",
                                                    user,
                                                })
                                            : undefined
                                    }
                                />
                            )}
                        </SettingsCard>
                    ) : (
                        <SettingsCard title="Users">
                            <p className="m-0 text-[13px] text-ink-muted">No users found</p>
                        </SettingsCard>
                    )}

                    {/* 2. Business Rules */}
                    <BusinessRulesCard
                        form={rules}
                        onChange={updateRules}
                        loading={savingRules || settingsLoading}
                        canUpdate={canUpdateSettings}
                        error={rulesError}
                    />

                    {/* 3. Password Policy */}
                    <PasswordPolicyCard
                        settings={settings}
                        loading={settingsLoading}
                        onSave={onSaveSettings}
                        canUpdate={canUpdateSettings}
                    />

                    {/* 4. Role Permissions */}
                    <RolePermissionsCard
                        roles={roles}
                        loading={loadingRoles}
                        error={rolesError}
                    />
                </div>
            </form>

            {userModal.open && (
                <UserFormModal
                    open
                    mode={userModal.mode}
                    user={userModal.user}
                    roles={rolesForModal}
                    currentUser={currentUser}
                    onClose={() =>
                        setUserModal({ open: false, mode: "create", user: null })
                    }
                    onSaved={handleUserSaved}
                />
            )}
        </div>
    );
    // return (
    //     <div className="flex flex-col gap-4">
    //         {usersNotice && <Alert type="success">{usersNotice}</Alert>}

    //         <form id="settings-form" onSubmit={handleSaveRules}>
    //             <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
    //                 {canViewUsers ? (
    //                     <SettingsCard
    //                         title="Users"
    //                         actions={
    //                             canCreateUser ? (
    //                                 <Button
    //                                     size="sm"
    //                                     variant="secondary"
    //                                     onClick={() =>
    //                                         setUserModal({
    //                                             open: true,
    //                                             mode: "create",
    //                                             user: null,
    //                                         })
    //                                     }
    //                                 >
    //                                     <UserPlus
    //                                         className="h-3.5 w-3.5"
    //                                         strokeWidth={2.2}
    //                                     />
    //                                     Invite user
    //                                 </Button>
    //                             ) : null
    //                         }
    //                         bodyClassName="p-0"
    //                     >
    //                         {usersError && (
    //                             <div className="px-5 pt-3">
    //                                 <Alert type="error">{usersError}</Alert>
    //                             </div>
    //                         )}

    //                         {loadingUsers ? (
    //                             <LoadingBlock label="Loading team membersâ€¦" />
    //                         ) : (
    //                             <UsersTable
    //                                 users={users}
    //                                 currentUserId={currentUser?.id}
    //                                 onEdit={
    //                                     canUpdateUser
    //                                         ? (user) =>
    //                                             setUserModal({
    //                                                 open: true,
    //                                                 mode: "edit",
    //                                                 user,
    //                                             })
    //                                         : undefined
    //                                 }
    //                             />
    //                         )}
    //                     </SettingsCard>
    //                 ) : (
    //                     <SettingsCard title="Users">
    //                         <p className="m-0 text-[13px] text-ink-muted">No users found</p>
    //                     </SettingsCard>
    //                 )}

    //                 <div className="flex min-w-0 flex-col gap-4">
    //                     <PasswordPolicyCard
    //                         settings={settings}
    //                         loading={settingsLoading}
    //                         onSave={onSaveSettings}
    //                         canUpdate={canUpdateSettings}
    //                     />
    //                     <BusinessRulesCard
    //                         form={rules}
    //                         onChange={updateRules}
    //                         loading={savingRules || settingsLoading}
    //                         canUpdate={canUpdateSettings}
    //                         error={rulesError}
    //                         notice={rulesNotice}
    //                     />
    //                     <RolePermissionsCard
    //                         roles={roles}
    //                         loading={loadingRoles}
    //                         error={rolesError}
    //                     />
    //                 </div>
    //             </div>
    //         </form>

    //         {userModal.open && (
    //             <UserFormModal
    //                 open
    //                 mode={userModal.mode}
    //                 user={userModal.user}
    //                 roles={rolesForModal}
    //                 currentUser={currentUser}
    //                 onClose={() =>
    //                     setUserModal({ open: false, mode: "create", user: null })
    //                 }
    //                 onSaved={handleUserSaved}
    //             />
    //         )}
    //     </div>
    // );
}