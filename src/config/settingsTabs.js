import { Bell, Calculator, ReceiptText, Route, Users } from "lucide-react";

export const SETTINGS_TABS = [
    {
        id: "users",
        label: "Users & roles",
        icon: Users,
        description: "Team members, roles and password policy.",
    },
    {
        id: "trip",
        label: "Trip rules",
        icon: Route,
        description: "Driver timing, POD rules and trip catalogues.",
    },
    {
        id: "billing",
        label: "Billing",
        icon: ReceiptText,
        description: "Company details, invoice prefix and credit terms.",
    },
    {
        id: "salary",
        label: "Salary formula",
        icon: Calculator,
        description: "Driver pay rates used for salary batches.",
    },
    {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
        description: "Choose which events reach the team and how.",
    },
];
