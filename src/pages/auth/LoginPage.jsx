import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../../components/ui/Alert";
import { PasswordField } from "../../components/ui/PasswordField";
import { TextField } from "../../components/ui/TextField";
import { Button } from "../../components/ui/Button";
import { Checkbox } from "../../components/ui/Checkbox";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { loginUser, selectAuth, setEmail, setPassword, toggleKeepSignedIn } from "../../store/slices/authSlice";
import { isValidEmail } from "../../utils/validators";

export function LoginPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const { email, password, keepSignedIn, loading, error, notice } =
        useSelector(selectAuth);
    const [validationError, setValidationError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setValidationError("");

        if (!email.trim() || !password) {
            setValidationError("Please enter your work email and password.");
            return;
        }
        if (!isValidEmail(email)) {
            setValidationError("Enter a valid work email address.");
            return;
        }

        try {
            await dispatch(
                loginUser({
                    email: email.trim(),
                    password,
                    keepSignedIn,
                }),
            ).unwrap();

            const from = location.state?.from;
            const target =
                typeof from === "string" &&
                    from.startsWith("/") &&
                    !from.startsWith("/login")
                    ? from
                    : "/";
            navigate(target, { replace: true });
        } catch (error) {
            console.log(error);
        }
    };

    return (
        <AuthLayout
            title="Sign in"
            subtitle="Use your VMG staff account."
            showAccessNote
        >
            <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                {notice && <Alert type="info">{notice}</Alert>}

                <TextField
                    id="work-email"
                    label="Work email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(event) => {
                        setValidationError("");
                        dispatch(setEmail(event.target.value));
                    }}
                    autoComplete="email"
                    autoFocus
                />

                <PasswordField
                    id="password"
                    label="Password"
                    value={password}
                    onChange={(event) => {
                        setValidationError("");
                        dispatch(setPassword(event.target.value));
                    }}
                    autoComplete="current-password"
                />

                <div className="mt-0.5 flex items-center justify-between gap-3">
                    <Checkbox
                        id="keep-signed-in"
                        label="Keep me signed in"
                        checked={keepSignedIn}
                        onChange={() => dispatch(toggleKeepSignedIn())}
                    />

                    <Link
                        to="/forgot-password"
                        className="text-[13px] font-semibold text-primary no-underline hover:underline"
                    >
                        Forgot password?
                    </Link>
                </div>

                {(validationError || error) && (
                    <Alert type="error">{validationError || error}</Alert>
                )}

                <div className="mt-1.5 flex justify-center">
                    <Button type="submit" loading={loading} className="min-w-[104px]">
                        {loading ? "Signing in..." : "Sign in"}
                    </Button>
                </div>
            </form>
        </AuthLayout>
    );
}