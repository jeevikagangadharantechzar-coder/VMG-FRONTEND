import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { VmgLogo } from "./components/ui/VmgLogo";
import { NAV_ITEMS } from "./config/navigation";
import { AppLayout } from "./layout/AppLayout";
import { DashboardPage } from "./pages/Dashboard";
import { ModulePlaceholder } from "./pages/ModulePlaceholder";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { OrderReviewPage } from "./pages/orders/OrderReviewPage";
import { SettingsPage } from "./pages/settings/SettingsPage";
import { RolesPermissionsPage } from "./pages/settings/RolesPermissionsPage";
import { ChangePasswordPage } from "./pages/auth/ChangePasswordPage";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { ResetPasswordPage } from "./pages/auth/ResetPasswordPage";
import { GuestRoute } from "./routes/GuestRoute";
import { PermissionRoute } from "./routes/PermissionRoute";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { bootstrapSession, selectAuth } from "./store/slices/authSlice";

function SessionLoader() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-surface">
            <div className="flex flex-col items-center gap-4">
                <VmgLogo className="h-14 w-[106px]" />
                <span
                    className="h-7 w-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
                    aria-hidden="true"
                />
                <p className="m-0 text-[13px] text-ink-muted">Loading your workspace...</p>
            </div>
        </div>
    );
}

function SessionBootstrap({ children }) {
    const dispatch = useDispatch();
    const { bootstrapping, token } = useSelector(selectAuth);
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        if (token) dispatch(bootstrapSession());
    }, [dispatch, token]);

    if (bootstrapping) return <SessionLoader />;

    return children;
}

export function AppRoutes() {
    return (
        <Routes>
            <Route
                path="/login"
                element={
                    <GuestRoute>
                        <LoginPage />
                    </GuestRoute>
                }
            />
            <Route
                path="/forgot-password"
                element={
                    <GuestRoute>
                        <ForgotPasswordPage />
                    </GuestRoute>
                }
            />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={
                <ProtectedRoute>
                    <AppLayout />
                </ProtectedRoute>
            }
            >
                <Route path="/" element={<DashboardPage />} />
                <Route path="/change-password" element={<ChangePasswordPage />} />

                <Route path="/orders" element={
                    <PermissionRoute permission="bookings.view">
                        <OrdersPage />
                    </PermissionRoute>
                }
                />

                <Route path="/orders/:orderId" element={
                    <PermissionRoute permission="bookings.view">
                        <OrderReviewPage />
                    </PermissionRoute>
                }
                />

                <Route path="/settings" element={
                    <PermissionRoute permission="settings.view">
                        <SettingsPage />
                    </PermissionRoute>
                }
                />

                <Route path="/settings/roles" element={
                    <PermissionRoute permission="roles.view">
                        <RolesPermissionsPage />
                    </PermissionRoute>
                }
                />

                {NAV_ITEMS.filter(
                    (item) =>
                        !["/", "/orders", "/settings", "/settings/roles"].includes(item.to),
                ).map((item) => (
                    <Route
                        key={item.to}
                        path={item.to}
                        element={
                            <PermissionRoute permission={item.permission}>
                                <ModulePlaceholder
                                    title={item.label}
                                    description={item.description}
                                    icon={item.icon}
                                />
                            </PermissionRoute>
                        }
                    />
                ))}
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return (
        <BrowserRouter>
            <SessionBootstrap>
                <AppRoutes />
            </SessionBootstrap>
        </BrowserRouter>
    );
}

export default App;
