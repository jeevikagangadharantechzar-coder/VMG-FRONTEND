import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as bookingsApi from "../../api/bookingsApi";
import { tabStatusParam } from "../../data/ordersData";

// Orders list state for the planner screen (O1). The page, search and
// toolbar filters live here because the topbar search drives them too;
// rows/meta/counts always come from the server (no local mock list).

const initialFilters = {
    pickupDate: "all",
    customer: "all",
};

const initialState = {
    list: [],
    meta: null,
    loading: false,
    error: null,
    activeTab: "new",
    search: "",
    filters: { ...initialFilters },
    selectedIds: [],
    page: 1,
    pageSize: 10,
    // Bumped after create/edit/confirm/assign/reject so the list refetches.
    refreshKey: 0,
};

function toISODate(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Pickup-date toolbar ranges -> backend `from`/`to` (inclusive, local days).
function pickupRange(range) {
    if (!range || range === "all") return {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (range === "today") {
        const day = toISODate(today);
        return { from: day, to: day };
    }
    if (range === "this-week") {
        const offset = (today.getDay() + 6) % 7;
        const start = new Date(today);
        start.setDate(start.getDate() - offset);
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        return { from: toISODate(start), to: toISODate(end) };
    }
    if (range === "this-month") {
        return {
            from: toISODate(new Date(today.getFullYear(), today.getMonth(), 1)),
            to: toISODate(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
        };
    }
    return {};
}

// O1: GET /bookings with the current tab/search/filters. `arg.search`
// lets the page pass its debounced search text.
export const fetchOrders = createAsyncThunk(
    "orders/fetchOrders",
    async (arg = {}, { getState, rejectWithValue }) => {
        const state = getState().orders;
        try {
            return await bookingsApi.listOrders({
                page: state.page,
                limit: state.pageSize,
                search: (arg.search ?? state.search)?.trim() || undefined,
                status: tabStatusParam(state.activeTab) || undefined,
                customerId:
                    state.filters.customer !== "all" ? state.filters.customer : undefined,
                ...pickupRange(state.filters.pickupDate),
            });
        } catch (error) {
            return rejectWithValue(error?.message || "Could not load orders.");
        }
    },
);

const ordersSlice = createSlice({
    name: "orders",
    initialState,
    reducers: {
        setActiveTab(state, action) {
            state.activeTab = action.payload;
            state.page = 1;
            state.selectedIds = [];
        },
        setSearch(state, action) {
            state.search = action.payload;
            state.page = 1;
        },
        setFilter(state, action) {
            const { name, value } = action.payload;
            if (name in state.filters) state.filters[name] = value;
            state.page = 1;
            state.selectedIds = [];
        },
        resetFilters(state) {
            state.filters = { ...initialFilters };
            state.search = "";
            state.page = 1;
            state.selectedIds = [];
        },
        toggleRowSelection(state, action) {
            const id = action.payload;
            state.selectedIds = state.selectedIds.includes(id)
                ? state.selectedIds.filter((current) => current !== id)
                : [...state.selectedIds, id];
        },
        setSelectedIds(state, action) {
            state.selectedIds = action.payload;
        },
        clearSelection(state) {
            state.selectedIds = [];
        },
        setPage(state, action) {
            state.page = Math.max(1, action.payload);
            state.selectedIds = [];
        },
        setPageSize(state, action) {
            state.pageSize = action.payload;
            state.page = 1;
            state.selectedIds = [];
        },
        bumpRefreshKey(state) {
            state.refreshKey += 1;
        },
        // Replace one row in place (used after an action returns the
        // updated booking, so the table reflects it before a refetch).
        upsertOrder(state, action) {
            const updated = action.payload;
            const index = state.list.findIndex(
                (order) => order.bookingId === updated.bookingId,
            );
            if (index >= 0) state.list[index] = updated;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchOrders.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchOrders.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload.items;
                state.meta = action.payload.meta;
            })
            .addCase(fetchOrders.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Could not load orders.";
                state.list = [];
                state.meta = null;
            });
    },
});

export const {
    setActiveTab,
    setSearch,
    setFilter,
    resetFilters,
    toggleRowSelection,
    setSelectedIds,
    clearSelection,
    setPage,
    setPageSize,
    bumpRefreshKey,
    upsertOrder,
} = ordersSlice.actions;

export const selectOrders = (state) => state.orders;
export const selectOrderList = (state) => state.orders.list;
export const selectOrdersMeta = (state) => state.orders.meta;
// Total order count for the sidebar badge (meta.counts.ALL from O1).
export const selectOrdersTotal = (state) => state.orders.meta?.counts?.ALL ?? null;
export const selectOrderById = (state, id) =>
    state.orders.list.find(
        (order) => String(order.id) === String(id) || String(order.bookingId) === String(id),
    );

export default ordersSlice.reducer;
