import { createSlice } from "@reduxjs/toolkit";
import { ORDERS } from "../../data/ordersData";

// New orders continue the seed numbering without colliding with each other.
let nextOrderNumber = ORDERS.reduce((highest, order) => {
    const numeric = Number(order.id.replace(/\D/g, ""));
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest;
}, 0);

const initialState = {
    list: ORDERS,
    activeTab: "new",
    search: "",
    filters: {
        pickupDate: "this-week",
        customer: "all",
        tripType: "all",
        goodsType: "all",
    },
    selectedIds: [],
    page: 1,
};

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
            state.filters = initialState.filters;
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
        addOrder: {
            reducer(state, action) {
                state.list.unshift(action.payload);
                state.activeTab = "new";
                state.search = "";
                state.page = 1;
                state.selectedIds = [];
            },
            prepare(values) {
                nextOrderNumber += 1;

                return {
                    payload: {
                        id: `ORD-${String(nextOrderNumber).padStart(5, "0")}`,
                        status: "new",
                        source: "Planner",
                        createdAt: new Date().toISOString(),
                        notes: "",
                        ...values,
                    },
                };
            },
        },
        updateOrder(state, action) {
            const { id, changes } = action.payload;
            const order = state.list.find((item) => item.id === id);
            if (order) Object.assign(order, changes);
        },
    },
});

export const { setActiveTab, setSearch, setFilter, resetFilters, toggleRowSelection, setSelectedIds, clearSelection, setPage,
    addOrder, updateOrder, } = ordersSlice.actions;

export const selectOrders = (state) => state.orders;
export const selectOrderList = (state) => state.orders.list;
export const selectOrderById = (state, id) =>
    state.orders.list.find((order) => order.id === id);

export default ordersSlice.reducer;
