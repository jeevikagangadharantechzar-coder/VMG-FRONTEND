import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import ordersReducer from "./slices/ordersSlice";
import uiReducer, { persistSidebarCollapsed, selectSidebarCollapsed, } from "./slices/uiSlice";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        orders: ordersReducer,
        ui: uiReducer,
    },
});

// Persist the sidebar preference outside the reducer so reducers stay pure.
let lastCollapsed = selectSidebarCollapsed(store.getState());
store.subscribe(() => {
    const collapsed = selectSidebarCollapsed(store.getState());
    if (collapsed !== lastCollapsed) {
        lastCollapsed = collapsed;
        persistSidebarCollapsed(collapsed);
    }
});

export default store;
