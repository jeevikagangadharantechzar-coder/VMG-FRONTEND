import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
// import { VmgLogo } from "./components/ui/VmgLogo";
import { NAV_ITEMS } from "./config/navigation";
import { AppLayout } from "./layout/AppLayout";
import { DashboardPage } from "./pages/Dashboard";
import { ModulePlaceholder } from "./pages/ModulePlaceholder";
import { AssignConsolePage } from "./pages/dispatch/AssignConsolePage";
import { DispatchPage } from "./pages/dispatch/DispatchPage";
import { OrdersPage } from "./pages/orders/OrdersPage";
import { NewOrderPage } from "./pages/orders/NewOrderPage";
import { OrderMatchesPage } from "./pages/orders/OrderMatchesPage";
import { OrderReviewPage } from "./pages/orders/OrderReviewPage";
import { AddCustomerPage } from "./pages/customers/AddCustomerPage";
import { CustomersPage } from "./pages/customers/CustomersPage";
import { CustomerApprovalPage } from "./pages/customers/CustomerApprovalPage";
import { CustomerDetailPage } from "./pages/customers/CustomerDetailPage";
import { DriversPage } from "./pages/drivers/DriversPage";
import { DriverDetailPage } from "./pages/drivers/DriverDetailPage";
import { TrucksPage } from "./pages/trucks/TrucksPage";
import { TruckDetailPage } from "./pages/trucks/TruckDetailPage";
import { TrackingPage } from "./pages/tracking/TrackingPage";
import { PodsPage } from "./pages/pods/PodsPage";
import { PodReviewPage } from "./pages/pods/PodReviewPage";
import { BillingPage } from "./pages/billing/BillingPage";
import { InvoiceDetailPage } from "./pages/billing/InvoiceDetailPage";
import { InvoicesPage } from "./pages/billing/InvoicesPage";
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
                {/* <VmgLogo className="h-14 w-[106px]" /> */}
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

                <Route path="/orders/new" element={
                    <PermissionRoute permission="bookings.create">
                        <NewOrderPage />
                    </PermissionRoute>
                }
                />

                <Route path="/orders/:orderId" element={
                    <PermissionRoute permission="bookings.view">
                        <OrderReviewPage />
                    </PermissionRoute>
                }
                />

                <Route path="/orders/:orderId/matches" element={
                    <PermissionRoute permission="bookings.view">
                        <OrderMatchesPage />
                    </PermissionRoute>
                }
                />

                <Route path="/dispatch" element={
                    <PermissionRoute permission="trips.view">
                        <DispatchPage />
                    </PermissionRoute>
                }
                />

                <Route path="/dispatch/assign/console" element={
                    <PermissionRoute permission="trips.view">
                        <AssignConsolePage />
                    </PermissionRoute>
                }
                />

                <Route path="/tracking" element={
                    <PermissionRoute permission="trips.track">
                        <TrackingPage />
                    </PermissionRoute>
                }
                />

                <Route path="/pods" element={
                    <PermissionRoute permission="pods.view">
                        <PodsPage />
                    </PermissionRoute>
                }
                />

                <Route path="/pods/:tripId" element={
                    <PermissionRoute permission="pods.view">
                        <PodReviewPage />
                    </PermissionRoute>
                }
                />

                <Route path="/billing" element={
                    <PermissionRoute permission="invoices.view">
                        <BillingPage />
                    </PermissionRoute>
                }
                />

                <Route path="/billing/invoices/:invoiceId" element={
                    <PermissionRoute permission="invoices.view">
                        <InvoiceDetailPage />
                    </PermissionRoute>
                }
                />

                <Route path="/invoices" element={
                    <PermissionRoute permission="payments.view">
                        <InvoicesPage />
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

                <Route path="/customers" element={
                    <PermissionRoute permission="customers.view">
                        <CustomersPage />
                    </PermissionRoute>
                }
                />

                <Route path="/customers/new" element={
                    <PermissionRoute permission="customers.create">
                        <AddCustomerPage />
                    </PermissionRoute>
                }
                />

                <Route path="/customers/approvals/:approvalId" element={
                    <PermissionRoute permission="customers.approve">
                        <CustomerApprovalPage />
                    </PermissionRoute>
                }
                />

                <Route path="/customers/:customerId/edit" element={
                    <PermissionRoute permission="customers.update">
                        <AddCustomerPage />
                    </PermissionRoute>
                }
                />

                <Route path="/customers/:customerId" element={
                    <PermissionRoute permission="customers.view">
                        <CustomerDetailPage />
                    </PermissionRoute>
                }
                />

                <Route path="/drivers" element={
                    <PermissionRoute permission="users.view">
                        <DriversPage />
                    </PermissionRoute>
                }
                />

                <Route path="/drivers/:driverId" element={
                    <PermissionRoute permission="users.view">
                        <DriverDetailPage />
                    </PermissionRoute>
                }
                />

                <Route path="/trucks" element={
                    <PermissionRoute permission="trucks.view">
                        <TrucksPage />
                    </PermissionRoute>
                }
                />

                <Route path="/trucks/:truckId" element={
                    <PermissionRoute permission="trucks.view">
                        <TruckDetailPage />
                    </PermissionRoute>
                }
                />

                {NAV_ITEMS.filter(
                    (item) =>
                        ![
                            "/",
                            "/orders",
                            "/dispatch",
                            "/tracking",
                            "/pods",
                            "/billing",
                            "/invoices",
                            "/settings",
                            "/settings/roles",
                            "/customers",
                            "/drivers",
                            "/trucks",
                        ].includes(item.to),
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
            <Toaster
                position="top-right"
                richColors
                closeButton
                duration={4000}
                toastOptions={{
                    style: { fontFamily: "var(--font-sans)" },
                }}
            />
        </BrowserRouter>
    );
}

export default App;
