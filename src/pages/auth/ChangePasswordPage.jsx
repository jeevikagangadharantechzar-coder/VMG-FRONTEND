import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";
import { Alert } from "../../components/ui/Alert";
import { PasswordField } from "../../components/ui/PasswordField";
import { PasswordRequirements } from "../../components/ui/PasswordRequirements";
import { Button } from "../../components/ui/Button";
import { usePasswordPolicy } from "../../hooks/usePasswordPolicy";
import { isPasswordValid } from "../../utils/passwordPolicy";
import { changePasswordUser, clearError, selectAuth } from "../../store/slices/authSlice";

export function ChangePasswordPage() {
    const dispatch = useDispatch();
    const { loading, error } = useSelector(selectAuth);

    const policy = usePasswordPolicy();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [validationError, setValidationError] = useState("");
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        dispatch(clearError());
    }, [dispatch]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setValidationError("");
        setSuccess(false);
        dispatch(clearError());

        if (!currentPassword) {
            setValidationError("Enter your current password.");
            return;
        }
        if (!isPasswordValid(newPassword, policy)) {
            setValidationError("Your new password does not meet the requirements below.");
            return;
        }
        if (newPassword === currentPassword) {
            setValidationError("Your new password must be different from the current password.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setValidationError("The new passwords do not match.");
            return;
        }

        try {
            await dispatch(
                changePasswordUser({ currentPassword, newPassword, confirmPassword }),
            ).unwrap();
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setSuccess(true);
        } catch (error) {
            console.log(error);
        }
    };

    return (
        <section className="mx-auto w-full max-w-2xl">
            <div className="mb-6">
                <Link
                    to="/"
                    className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary no-underline hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                    Back to dashboard
                </Link>
                <p className="m-0 mb-1 text-[12px] font-bold tracking-[0.08em] text-primary uppercase">
                    Account security
                </p>
                <h1 className="m-0 text-[30px] leading-[36px] font-bold tracking-[-0.02em] text-ink">
                    Change password
                </h1>
                <p className="m-0 mt-1.5 text-[14px] leading-[20px] text-ink-muted">
                    Update the password for your VMG staff account.
                </p>
            </div>

            <div className="rounded-xl border border-line-soft bg-surface p-5 shadow-card sm:p-7">
                {success && (
                    <Alert type="success" className="mb-5">
                        <p className="m-0 font-semibold">Password changed successfully.</p>
                        <p className="m-0 mt-0.5">
                            For security, other devices have been signed out. This device stays
                            signed in.
                        </p>
                    </Alert>
                )}

                <div className="mb-5 flex items-start gap-2.5 rounded-control bg-surface-subtle px-3.5 py-3 text-ink-soft">
                    <KeyRound
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <p className="m-0 text-[12.5px] leading-[18px]">
                        Changing your password signs out other sessions. You will stay signed
                        in on this device.
                    </p>
                </div>

                <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                    <PasswordField
                        id="current-password"
                        label="Current password"
                        placeholder="Enter your current password"
                        value={currentPassword}
                        onChange={(event) => {
                            setValidationError("");
                            setSuccess(false);
                            setCurrentPassword(event.target.value);
                        }}
                        autoComplete="current-password"
                    />

                    <div className="flex flex-col gap-2">
                        <PasswordField
                            id="new-password"
                            label="New password"
                            placeholder="Create a new password"
                            value={newPassword}
                            onChange={(event) => {
                                setValidationError("");
                                setSuccess(false);
                                setNewPassword(event.target.value);
                            }}
                            autoComplete="new-password"
                        />
                        <PasswordRequirements password={newPassword} policy={policy} />
                    </div>

                    <PasswordField
                        id="confirm-new-password"
                        label="Confirm new password"
                        placeholder="Re-enter your new password"
                        value={confirmPassword}
                        onChange={(event) => {
                            setValidationError("");
                            setSuccess(false);
                            setConfirmPassword(event.target.value);
                        }}
                        autoComplete="new-password"
                    />

                    {confirmPassword && newPassword !== confirmPassword && (
                        <p className="m-0 text-[12px] leading-[16px] text-danger">
                            The new passwords do not match.
                        </p>
                    )}

                    {(validationError || error) && (
                        <Alert type="error">{validationError || error}</Alert>
                    )}

                    <div className="mt-1 flex flex-wrap items-center gap-3">
                        <Button
                            type="submit"
                            loading={loading}
                            className="min-w-[170px]"
                        >
                            {loading ? "Updating..." : "Update password"}
                        </Button>
                        <Button to="/" variant="secondary">
                            Cancel
                        </Button>
                    </div>
                </form>
            </div>

            {success && (
                <div className="mt-4 flex items-center gap-2 text-[13px] text-success">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    Your new password is active immediately.
                </div>
            )}
        </section>
    );
}