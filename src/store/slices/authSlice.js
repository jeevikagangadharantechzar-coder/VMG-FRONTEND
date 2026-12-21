import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authApi } from "../../api/authApi";
import { clearStoredAuth, getStoredToken, readStoredAuth, saveStoredAuth, updateStoredAuth, } from "../../utils/authStorage";
import { disablePush } from "../../utils/webPush";
import { WEB_PANEL_ACCESS_MESSAGE, canAccessWebPanel } from "../../utils/webPanelAccess";

const stored = readStoredAuth();

// A persisted customer/driver session (saved before the web-panel
// restriction existed) must not resurrect a blocked user on page load.
const storedUserIsBlocked = Boolean(stored?.user && !canAccessWebPanel(stored.user));
if (storedUserIsBlocked) clearStoredAuth();
const validStored = storedUserIsBlocked ? null : stored;

const initialState = {
    email: "",
    password: "",
    keepSignedIn: validStored ? validStored.storage === "local" : true,
    token: validStored?.token ?? null,
    user: validStored?.user ?? null,
    isAuthenticated: Boolean(validStored?.token),
    loading: false,
    bootstrapping: Boolean(validStored?.token),
    error: null,
    notice: null,
};

// Sign in and persist the token in localStorage or sessionStorage. 
export const loginUser = createAsyncThunk(
    "auth/loginUser", async ({ email, password, keepSignedIn }, { rejectWithValue }) => {
        try {
            const data = await authApi.login({ email, password });

            // Staff-only web panel (mirrors backend requireStaff): customer
            // and driver logins belong to the mobile apps, so reject them
            // here BEFORE persisting the token they were just issued. The
            // rejection surfaces as the login form's error alert and the
            // user is never navigated into the panel.
            if (!canAccessWebPanel(data.user)) {
                return rejectWithValue(WEB_PANEL_ACCESS_MESSAGE);
            }

            saveStoredAuth({ token: data.token, user: data.user }, keepSignedIn);
            return { token: data.token, user: data.user, keepSignedIn };
        } catch (error) {
            return rejectWithValue(error.message || "Unable to sign in.");
        }
    },
);

// Validate a persisted token on app start and refresh the user/permissions. 
export const bootstrapSession = createAsyncThunk(
    "auth/bootstrapSession",
    async (_, { getState }) => {
        const token = getStoredToken();
        if (!token) return { token: null, user: null };

        try {
            const user = await authApi.getMe();

            // The role may have changed since login (account turned into a
            // customer/driver login): evict blocked users on every boot.
            if (!canAccessWebPanel(user)) {
                clearStoredAuth();
                return { token: null, user: null, warning: WEB_PANEL_ACCESS_MESSAGE };
            }

            updateStoredAuth({ user });
            return { token, user };
        } catch (error) {
            // 401/403 means the session is no longer valid -> drop it.
            if (error.status === 401 || error.status === 403) {
                clearStoredAuth();
                return { token: null, user: null, expired: true };
            }

            // Backend temporarily unreachable: keep the cached session so the app still opens, but surface a non-blocking warning.
            const cached = readStoredAuth();
            const cachedUser = cached?.user ?? getState().auth.user;

            // Even when the backend is unreachable, a cached customer/driver
            // session stays blocked from the web panel.
            if (cachedUser && !canAccessWebPanel(cachedUser)) {
                clearStoredAuth();
                return { token: null, user: null, warning: WEB_PANEL_ACCESS_MESSAGE };
            }

            return {
                token: cached?.token ?? token,
                user: cachedUser,
                warning: "Could not verify your session. Some features may be unavailable.",
            };
        }
    },
);

//  Change the logged-in user's password and replace the token with the fresh one. 
export const changePasswordUser = createAsyncThunk(
    "auth/changePasswordUser",
    async (payload, { rejectWithValue }) => {
        try {
            const data = await authApi.changePassword(payload);
            updateStoredAuth({ token: data.token });
            return { token: data.token };
        } catch (error) {
            return rejectWithValue({
                message: error.message || "Unable to change password.",
                errors: error.errors,
            });
        }
    },
);

//  Drop the local session even if the logout call fails
export const logoutUser = createAsyncThunk("auth/logoutUser", async () => {
    try {
        // Stop push notifications for this browser while the token still works.
        await disablePush();
        await authApi.logout();
    } catch {
        // JWT is stateless - a failed logout call must never block signing out locally.
    } finally {
        clearStoredAuth();
    }
    return true;
});

const resetSession = (state) => {
    state.email = "";
    state.password = "";
    state.token = null;
    state.user = null;
    state.isAuthenticated = false;
    state.loading = false;
    state.bootstrapping = false;
    state.error = null;
    state.notice = null;
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setEmail(state, action) {
            state.email = action.payload;
            state.error = null;
        },
        setPassword(state, action) {
            state.password = action.payload;
            state.error = null;
        },
        toggleKeepSignedIn(state) {
            state.keepSignedIn = !state.keepSignedIn;
        },
        clearError(state) {
            state.error = null;
        },
        clearNotice(state) {
            state.notice = null;
        },
        sessionExpired(state) {
            resetSession(state);
            state.notice = "Your session has expired. Please sign in again.";
        },
        webAccessDenied(state) {
            resetSession(state);
            state.notice = WEB_PANEL_ACCESS_MESSAGE;
        },
        logout(state) {
            resetSession(state);
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.notice = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.isAuthenticated = true;
                state.token = action.payload.token;
                state.user = action.payload.user;
                state.keepSignedIn = action.payload.keepSignedIn;
                state.password = "";
                state.error = null;
                state.notice = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Unable to sign in.";
            })
            .addCase(bootstrapSession.pending, (state) => {
                state.bootstrapping = true;
            })
            .addCase(bootstrapSession.fulfilled, (state, action) => {
                state.bootstrapping = false;
                if (action.payload.token) {
                    state.token = action.payload.token;
                    state.user = action.payload.user;
                    state.isAuthenticated = true;
                } else {
                    state.token = null;
                    state.user = null;
                    state.isAuthenticated = false;
                    if (action.payload.expired) {
                        state.notice = "Your session has expired. Please sign in again.";
                    }
                }
                if (action.payload.warning) state.notice = action.payload.warning;
            })
            .addCase(bootstrapSession.rejected, (state) => {
                state.bootstrapping = false;
            })
            .addCase(changePasswordUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(changePasswordUser.fulfilled, (state, action) => {
                state.loading = false;
                state.token = action.payload.token;
                state.isAuthenticated = true;
                state.error = null;
            })
            .addCase(changePasswordUser.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload?.message || "Unable to change password.";
            })
            .addCase(logoutUser.fulfilled, resetSession)
            .addCase(logoutUser.rejected, resetSession);
    },
});

export const { setEmail, setPassword, toggleKeepSignedIn, clearError, clearNotice, sessionExpired, webAccessDenied, logout } = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectUser = (state) => state.auth.user;
export const selectCanAccessWebPanel = (state) => canAccessWebPanel(state.auth.user);
export const selectPermissions = (state) => state.auth.user?.permissions ?? [];

export default authSlice.reducer;
