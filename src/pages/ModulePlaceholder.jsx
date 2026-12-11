import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";

//  Temporary screen for modules whose API integration is still pending
//  Keeps the sidebar navigation fully working instead of linking to 404s

export function ModulePlaceholder({ title, description, icon: Icon }) {
    return (
        <div>
            <PageHeader
                eyebrow="Module"
                title={title}
                description={description}
                actions={
                    <Button to="/" variant="secondary">
                        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                        Back to dashboard
                    </Button>
                }
            />

            <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <span
                    className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary"
                    aria-hidden="true"
                >
                    {Icon ? <Icon className="h-6 w-6" strokeWidth={1.8} /> : null}
                </span>
                <h2 className="m-0 mt-4 text-[17px] font-semibold text-ink">
                    {title} is being wired up
                </h2>
                <p className="m-0 mt-1.5 max-w-md text-[13px] leading-5 text-ink-muted">
                    The navigation, permissions and layout are ready. This workspace will
                    connect to the live API in the next step.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <Button to="/" variant="primary">
                        Go to dashboard
                    </Button>
                    <Link
                        to="/change-password"
                        className="text-[12.5px] font-semibold text-primary no-underline hover:underline"
                    >
                        Account security
                    </Link>
                </div>
            </Card>
        </div>
    );
}
