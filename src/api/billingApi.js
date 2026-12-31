import { apiClient } from "./client";
import { toQuery } from "./query";

// Admin web: Billing + Invoices & payments, backend module /api/billing.
// Every invoice has `state` (DRAFT | UNPAID | PARTLY_PAID | OVERDUE | PAID | VOID),
// `stateLabel`, `total`, `amountPaid` and `balance`. Actions return the whole
// response ({ message, data }) so pages can toast the server's message.
const paged = async (path, params) => {
    const response = await apiClient(`${path}${toQuery(params)}`);
    return { items: response?.data ?? [], meta: response?.meta ?? null };
};

const post = (path, body = {}) => apiClient(path, { method: "POST", body });

export const billingApi = {
    // GET /billing/summary — outstanding, overdue, collected this month, drafts, unbilled
    summary: async () => (await apiClient("/billing/summary"))?.data ?? null,

    // GET /billing/unbilled — completed trips not invoiced, grouped by customer
    unbilled: async (params = {}) => {
        const response = await apiClient(`/billing/unbilled${toQuery(params)}`);
        return { customers: response?.data ?? [], meta: response?.meta ?? null };
    },

    // GET /billing/invoices?tab=draft|unpaid|overdue|paid|void|all
    listInvoices: (params = {}) => paged("/billing/invoices", params),
    getInvoice: async (id) => (await apiClient(`/billing/invoices/${id}`))?.data ?? null,

    createInvoice: (body) => post("/billing/invoices", body),
    generateDrafts: (body = {}) => post("/billing/invoices/generate", body),
    updateInvoice: (id, body) => apiClient(`/billing/invoices/${id}`, { method: "PUT", body }),
    deleteInvoice: (id) => apiClient(`/billing/invoices/${id}`, { method: "DELETE" }),
    issueInvoice: (id) => post(`/billing/invoices/${id}/issue`),
    sendInvoice: (id) => post(`/billing/invoices/${id}/send`),
    voidInvoice: (id, reason) => post(`/billing/invoices/${id}/void`, { reason }),

    // Payments
    addPayment: (invoiceId, body) => post(`/billing/invoices/${invoiceId}/payments`, body),
    updatePayment: (id, body) => apiClient(`/billing/payments/${id}`, { method: "PUT", body }),
    removePayment: (id) => apiClient(`/billing/payments/${id}`, { method: "DELETE" }),
    listPayments: (params = {}) => paged("/billing/payments", params),
};
