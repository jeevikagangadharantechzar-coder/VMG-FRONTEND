import { Check } from "lucide-react";
import { getPasswordChecks } from "../../utils/passwordPolicy";

export function PasswordRequirements({ password, policy, className = "" }) {
    const checks = getPasswordChecks(password, policy);

    return (
        <ul
            className={`m-0 flex list-none flex-col gap-1.5 p-0 text-[12px] leading-[16px] ${className}`}
            aria-label="Password requirements"
        >
            {checks.map((check) => (
                <li
                    key={check.key}
                    className={`flex items-center gap-2 ${check.met ? "text-success" : "text-ink-muted"
                        }`}
                >
                    <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${check.met ? "bg-success-soft" : "bg-line-soft"
                            }`}
                        aria-hidden="true"
                    >
                        {check.met ? (
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        ) : (
                            <span className="h-1 w-1 rounded-full bg-ink-muted/60" />
                        )}
                    </span>
                    <span>
                        {check.label}
                        <span className="sr-only">
                            {check.met ? " (met)" : " (not met)"}
                        </span>
                    </span>
                </li>
            ))}
        </ul>
    );
}
