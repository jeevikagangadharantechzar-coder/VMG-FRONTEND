import { useState } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { authApi } from "../../api/authApi";
import { Alert } from "../../components/ui/Alert";
import { TextField } from "../../components/ui/TextField";
import { Button } from "../../components/ui/Button";
import { isValidEmail } from "../../utils/validators";
import { AuthLayout } from "../../components/auth/AuthLayout";

export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState("idle");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const isLoading = status === "loading";

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!email.trim()) {
            setError("Enter the work email linked to your account.");
            return;
        }
        if (!isValidEmail(email)) {
            setError("Enter a valid work email address.");
            return;
        }

        setStatus("loading");
        try {
            const data = await authApi.forgotPassword({ email: email.trim() });
            setResult(data);
            setStatus("success");
        } catch (requestError) {
            setStatus("idle");
            setError(
                requestError.message ||
                "Unable to send the reset link. Please try again.",
            );
        }
    };

    if (status === "success") {
        return (
            <AuthLayout
                title="Check your email"
                subtitle="We've sent password reset instructions to your inbox."
            >
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 rounded-control border border-success-border bg-success-soft px-4 py-3.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-success shadow-card">
                            <MailCheck className="h-[18px] w-[18px]" strokeWidth={2} />
                        </span>
                        <div className="text-[13px] leading-[19px] text-success">
                            <p className="m-0 font-semibold">
                                If that email is registered, a reset link has been sent.
                            </p>
                            <p className="m-0 mt-0.5">
                                The link expires in {result?.expiresInMinutes ?? "a short while"}.
                                Check your spam folder if you don't see it.
                            </p>
                        </div>
                    </div>

                    {result?.resetLink && (
                        <Alert type="info">
                            <p className="m-0 font-semibold">Development mode</p>
                            <p className="m-0 mt-0.5">
                                SMTP is not configured, so the reset link is shown here:{" "}
                                <a
                                    className="font-semibold break-all underline"
                                    href={result.resetLink}
                                >
                                    Open reset link
                                </a>
                            </p>
                        </Alert>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setStatus("idle");
                                setResult(null);
                            }}
                        >
                            Send another link
                        </Button>
                        <Button to="/login" variant="ghost">
                            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                            Back to sign in
                        </Button>
                    </div>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Forgot password"
            subtitle="Enter your work email and we'll send you a link to reset it."
        >
            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                <TextField
                    id="reset-email"
                    label="Work email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(event) => {
                        setError("");
                        setEmail(event.target.value);
                    }}
                    autoComplete="email"
                    autoFocus
                />

                {error && <Alert type="error">{error}</Alert>}

                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <Button
                        type="submit"
                        loading={isLoading}
                        className="min-w-[150px]"
                    >
                        {isLoading ? "Sending..." : "Send reset link"}
                    </Button>
                    <Button to="/login" variant="ghost">
                        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                        Back to sign in
                    </Button>
                </div>

                <p className="m-0 text-[12px] leading-[18px] text-ink-muted">
                    For security we respond the same way whether or not the email is
                    registered.
                </p>
            </form>
        </AuthLayout>
    );
}