import { useState } from "react";
import { useDispatch } from "react-redux";
import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../../api/authApi";
import { Alert } from "../../components/ui/Alert";
import { PasswordField } from "../../components/ui/PasswordField";
import { PasswordRequirements } from "../../components/ui/PasswordRequirements";
import { Button } from "../../components/ui/Button";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { usePasswordPolicy } from "../../hooks/usePasswordPolicy";
import { logout } from "../../store/slices/authSlice";
import { clearStoredAuth } from "../../utils/authStorage";
import { isPasswordValid } from "../../utils/passwordPolicy";

export function ResetPasswordPage() {
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const token = (searchParams.get("token") ?? "").trim();

    const policy = usePasswordPolicy();
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!isPasswordValid(newPassword, policy)) {
            setError("Your new password does not meet the requirements below.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setError("The passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            await authApi.resetPassword({ token, newPassword, confirmPassword });
            // The reset invalidates every existing token. Drop any cached session so an already-signed-in browser is not stuck on a dead token.
            clearStoredAuth();
            dispatch(logout());
            setSuccess(true);
            setNewPassword("");
            setConfirmPassword("");
        } catch (requestError) {
            setError(
                requestError.message ||
                "Unable to reset your password. The link may have expired.",
            );
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <AuthLayout
                title="Reset link is incomplete"
                subtitle="This password reset link is missing its security token."
            >
                <div className="flex flex-col gap-5">
                    <Alert type="error">
                        The link may have been truncated by your email client. Request a new
                        password reset link and try again.
                    </Alert>
                    <div className="flex flex-wrap gap-3">
                        <Button to="/forgot-password">Request a new link</Button>
                        <Button to="/login" variant="ghost">
                            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                            Back to sign in
                        </Button>
                    </div>
                </div>
            </AuthLayout>
        );
    }

    if (success) {
        return (
            <AuthLayout
                title="Password updated"
                subtitle="Your password has been reset successfully."
            >
                <div className="flex flex-col gap-5">
                    <div className="flex items-start gap-3 rounded-control border border-success-border bg-success-soft px-4 py-3.5 text-success">
                        <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                        <p className="m-0 text-[13px] leading-[19px]">
                            You can now sign in with your new password. For security, any other
                            open sessions have been signed out.
                        </p>
                    </div>
                    <Button to="/login" className="w-fit">
                        Continue to sign in
                    </Button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Choose a new password"
            subtitle="Your reset link is valid for a limited time."
        >
            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                <div className="flex items-start gap-2.5 rounded-control bg-surface-muted px-3.5 py-3 text-ink-soft">
                    <KeyRound
                        className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                        strokeWidth={2}
                        aria-hidden="true"
                    />
                    <p className="m-0 text-[12.5px] leading-[18px]">
                        Choose a strong password you haven't used before.
                    </p>
                </div>

                <div className="flex flex-col gap-2">
                    <PasswordField
                        id="new-password"
                        label="New password"
                        placeholder="Create a new password"
                        value={newPassword}
                        onChange={(event) => {
                            setError("");
                            setNewPassword(event.target.value);
                        }}
                        autoComplete="new-password"
                    />
                    <PasswordRequirements password={newPassword} policy={policy} />
                </div>

                <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(event) => {
                        setError("");
                        setConfirmPassword(event.target.value);
                    }}
                    autoComplete="new-password"
                />

                {confirmPassword && newPassword !== confirmPassword && (
                    <p className="m-0 text-[12px] leading-[16px] text-danger">
                        The passwords do not match.
                    </p>
                )}

                {error && <Alert type="error">{error}</Alert>}

                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <Button
                        type="submit"
                        loading={loading}
                        className="min-w-[150px]"
                    >
                        {loading ? "Updating..." : "Reset password"}
                    </Button>
                    <Button to="/login" variant="ghost">
                        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                        Back to sign in
                    </Button>
                </div>
            </form>
        </AuthLayout>
    );
}