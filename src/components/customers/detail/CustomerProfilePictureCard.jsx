import { Upload } from "lucide-react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { VmgLogo } from "../../ui/VmgLogo";
import { resolveAssetUrl } from "../../../utils/assetUrl";

/** Customer avatar with a replace action. Hidden when no picture is returned. */
export function CustomerProfilePictureCard({ picture }) {
    if (!picture) return null;

    return (
        <Card className="overflow-hidden">
            <div className="border-b border-line-soft px-4 py-4 sm:px-5">
                <h2 className="m-0 text-[17px] leading-6 font-semibold text-ink">
                    Profile picture
                </h2>
            </div>

            <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-soft bg-surface">
                    {picture === "vmg" ? (
                        <VmgLogo className="h-9 w-14" />
                    ) : (
                        <img
                            src={resolveAssetUrl(picture)}
                            alt="Customer profile picture"
                            className="h-full w-full object-cover"
                        />
                    )}
                </div>

                <Button variant="secondary" size="sm">
                    <Upload className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Replace
                </Button>
            </div>
        </Card>
    );
}
