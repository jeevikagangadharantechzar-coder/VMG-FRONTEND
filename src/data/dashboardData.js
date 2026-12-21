import {
    ClipboardCheck,
    ClipboardList,
    ReceiptText,
    Route,
    Siren,
    Ticket,
    Truck,
    Users,
} from "lucide-react";

export const DASHBOARD_STATS = [
    {
        id: "orders-review",
        label: "Trips to review",
        value: "6",
        note: "2 new since 9:00 AM",
        icon: ClipboardList,
        tone: "primary",
        to: "/orders",
    },
    {
        id: "active-trips",
        label: "Active trips",
        value: "14",
        note: "3 of 30 pickup · 11 in transit",
        icon: Route,
        tone: "primary",
        to: "/dispatch",
    },
    {
        id: "pod-verify",
        label: "POD to verify",
        value: "4",
        note: "1 waiting for upload",
        icon: ClipboardCheck,
        tone: "primary",
        to: "/pods",
    },
    {
        id: "ready-bill",
        label: "Ready to bill",
        value: "9",
        note: "RM 16,420 unbilled",
        icon: ReceiptText,
        tone: "primary",
        to: "/billing",
    },
    {
        id: "open-tickets",
        label: "Open tickets",
        value: "2",
        note: "1 truck breakdown",
        icon: Ticket,
        tone: "danger",
        to: "/tickets",
    },
];

export const NEEDS_ACTION = [
    {
        id: "pod-pending",
        icon: ClipboardCheck,
        tone: "primary",
        title: "POD pending",
        reference: "TRP-24030",
        detail:
            "Lori Sedani submitted 2 of 4 PODs. New photos are pending review.",
        action: "Send reminder",
        to: "/pods",
    },
    {
        id: "driver-rejected",
        icon: Truck,
        tone: "warning",
        title: "Driver rejected",
        reference: "TRP-24031",
        detail: "Ahmad Faiz rejected “MH-7729 (2)”. Reason: truck breakdown.",
        action: "Reassign",
        to: "/dispatch",
    },
    {
        id: "emergency-ticket",
        icon: Siren,
        tone: "danger",
        title: "Emergency ticket",
        reference: "TKT-0915",
        detail: "Truck breakdown on trip G-24022. Needs a PIC now.",
        action: "Assign PIC",
        to: "/tickets",
    },
    {
        id: "new-registration",
        icon: Users,
        tone: "primary",
        title: "New registration",
        reference: "Spritzer Ipoh",
        detail: "Customer submitted registration and billing details for approval.",
        action: "Review",
        to: "/customers",
    },
];

export const TRIPS_BY_STATUS = [
    { label: "Under review", count: 6, tone: "review", to: "/orders" },
    { label: "Awaiting driver", count: 3, tone: "awaiting", to: "/dispatch" },
    { label: "Driver confirmed", count: 5, tone: "confirmed", to: "/dispatch" },
    { label: "In transit", count: 11, tone: "transit", to: "/tracking" },
    { label: "POD pending", count: 4, tone: "pod", to: "/pods" },
    { label: "Completed today", count: 18, tone: "completed", to: "/dispatch" },
];

export const TODAYS_TRIPS = [
    {
        id: "TRP-24018",
        time: "9:00 AM",
        customer: "Chuan Sin Sdn Bhd",
        route: "Taiping → Shah Alam",
        driver: "Ahmad Faiz",
        status: "In transit",
        tone: "primary",
    },
    {
        id: "TRP-24021",
        time: "7:30 AM",
        customer: "Chuan Sin Sdn Bhd",
        route: "Taiping → Penang",
        driver: "Mohd Hafiz",
        status: "Completed",
        tone: "success",
    },
    {
        id: "TRP-24027",
        time: "10:00 AM",
        customer: "Spritzer Ipoh",
        route: "Ipoh → Klang",
        driver: "Lee Chee",
        status: "Breakdown",
        tone: "danger",
    },
    {
        id: "TRP-24031",
        time: "2:00 PM",
        customer: "Hup Seng Sdn Bhd",
        route: "Kulim → Prai",
        driver: "Unassigned",
        status: "Reassign",
        tone: "warning",
    },
];

export const OPEN_DISPATCH = [
    {
        id: "TRP-24041",
        route: "Taiping → Klang",
        load: "12 t · Pallet",
        pickup: "Today, 4:00 PM",
    },
    {
        id: "TRP-24042",
        route: "Ipoh → Penang",
        load: "8 t · Bag",
        pickup: "Tomorrow, 8:00 AM",
    },
    {
        id: "TRP-24043",
        route: "Shah Alam → Melaka",
        load: "10 t · Loose",
        pickup: "Tomorrow, 11:30 AM",
    },
];

export const REVENUE = {
    total: "RM 248,600",
    change: "+2.5%",
    comparison: "vs Nov",
    months: [
        { label: "Jul", invoiced: 182, collected: 148 },
        { label: "Aug", invoiced: 214, collected: 176 },
        { label: "Sep", invoiced: 198, collected: 168 },
        { label: "Oct", invoiced: 228, collected: 194 },
        { label: "Nov", invoiced: 216, collected: 201 },
        { label: "Dec", invoiced: 248.6, collected: 214 },
    ],
};
