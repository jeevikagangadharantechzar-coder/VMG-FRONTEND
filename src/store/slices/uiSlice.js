import { createSlice } from "@reduxjs/toolkit";

const SIDEBAR_STORAGE_KEY = "vmg.ui.sidebarCollapsed";

/** Restore the desktop sidebar preference; ignore private-mode storage errors. */
function readSidebarCollapsed() {
    try {
        return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
    } catch {
        return false;
    }
}

export function persistSidebarCollapsed(collapsed) {
    try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
        // Storage is optional - the UI still works for this session.
    }
}

const initialState = {
    sidebarCollapsed: readSidebarCollapsed(),
    mobileSidebarOpen: false,
};

const uiSlice = createSlice({
    name: "ui",
    initialState,
    reducers: {
        toggleSidebar(state) {
            state.sidebarCollapsed = !state.sidebarCollapsed;
        },
        setSidebarCollapsed(state, action) {
            state.sidebarCollapsed = Boolean(action.payload);
        },
        openMobileSidebar(state) {
            state.mobileSidebarOpen = true;
        },
        closeMobileSidebar(state) {
            state.mobileSidebarOpen = false;
        },
        toggleMobileSidebar(state) {
            state.mobileSidebarOpen = !state.mobileSidebarOpen;
        },
    },
});

export const { toggleSidebar, setSidebarCollapsed, openMobileSidebar, closeMobileSidebar, toggleMobileSidebar } = uiSlice.actions;

export const selectUi = (state) => state.ui;
export const selectSidebarCollapsed = (state) => state.ui.sidebarCollapsed;
export const selectMobileSidebarOpen = (state) => state.ui.mobileSidebarOpen;

export default uiSlice.reducer;
