import { Check, ShieldCheck } from "lucide-react";
import { VmgLogo } from "../ui/VmgLogo";

const FEATURE_HIGHLIGHTS = [
    "Live GPS tracking for every truck",
    "Driver reaches pickup 1 hour before loading",
    "Single, weekly and monthly billing",
];

export function AuthLayout({
    title,
    subtitle,
    children,
    footer,
    showAccessNote = false,
}) {
    return (
        <div className="grid min-h-screen grid-cols-1 bg-surface lg:grid-cols-2">
            <section
                className="flex items-center justify-start bg-gradient-to-br from-primary to-primary-dark px-7 py-10 text-white lg:px-16 lg:py-14"
                aria-label="Platform overview"
            >
                <div>
                    <h1 className="m-0 mb-4 text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-white lg:text-[44px] lg:leading-[52px]">
                        Run every trip from one place
                    </h1>
                    <p className="m-0 mb-7 text-[17px] leading-[28px] font-normal text-white/90">
                        Review orders, set trip types, join one-way trips into two-way,
                        assign drivers and trucks, verify POD, bill customers and pay
                        drivers.
                    </p>

                    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
                        {FEATURE_HIGHLIGHTS.map((item) => (
                            <li
                                key={item}
                                className="flex items-center gap-3 text-[17px] leading-[22px] font-medium text-white/95"
                            >
                                <span
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
                                    aria-hidden="true"
                                >
                                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                                </span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section
                className="flex items-center justify-center bg-surface px-6 py-10 lg:px-8 lg:py-12"
                aria-label={title}
            >
                <div className="w-full max-w-[500px]">
                    <div className="mb-7 flex justify-center">
                        <VmgLogo className="h-[72px] w-[136px]" />
                    </div>

                    <div className="mb-6">
                        <h2 className="m-0 mb-1.5 text-[28px] leading-[34px] font-bold tracking-[-0.015em] text-ink">
                            {title}
                        </h2>
                        {subtitle && (
                            <p className="m-0 text-[15px] leading-[20px] font-normal text-ink-muted">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {children}

                    {footer}

                    {showAccessNote && (
                        <div className="mt-6 flex items-start gap-2.5 rounded-control bg-surface-muted px-3.5 py-3">
                            <ShieldCheck
                                className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                            <p className="m-0 text-[12.5px] leading-[18px] text-ink-muted">
                                Access is role based: Admin, Planner, Finance and Management.
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}