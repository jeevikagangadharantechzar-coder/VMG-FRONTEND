import { CustomerSectionCard } from "../detail/CustomerSectionCard";
import { Checkbox } from "../../ui/Checkbox";
import { TextField } from "../../ui/TextField";

const FIELD_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2";

function ContactFields({ idPrefix, title, contact, errors, pathPrefix, onChange }) {
    const field = (name, label, props = {}) => (
        <TextField
            id={`${idPrefix}-${name}`}
            label={label}
            value={contact?.[name] ?? ""}
            onChange={(event) => onChange(name, event.target.value)}
            error={errors?.[`${pathPrefix}.${name}`]}
            {...props}
        />
    );

    return (
        <div className="flex flex-col gap-3">
            <p className="m-0 text-[13px] font-semibold text-ink-soft">{title}</p>
            <div className={FIELD_GRID}>
                {field("fullName", "Full name", {
                    placeholder: "e.g. Catherine Tan",
                    autoComplete: "name",
                })}
                {field("email", "Email", {
                    type: "email",
                    placeholder: "name@company.com",
                    autoComplete: "email",
                })}
                {field("mobileNo", "Mobile no", {
                    type: "tel",
                    placeholder: "e.g. 60162112117",
                    autoComplete: "tel",
                })}
                {field("phoneNo", "Phone no (optional)", {
                    type: "tel",
                    placeholder: "e.g. 6058012663",
                })}
                {field("ext", "Ext (optional)", { placeholder: "e.g. 123" })}
                {field("faxNo", "Fax no (optional)", {
                    type: "tel",
                    placeholder: "e.g. 6058012663",
                })}
            </div>
        </div>
    );
}

/**
 * One contact group on the Add customer form (operation / finance / POD).
 * The primary contact is required by the backend; the secondary contact is
 * optional and can be expanded when needed.
 */
export function ContactSection({
    title,
    description,
    groupKey,
    group,
    errors,
    onChange,
    onToggleSecondary,
}) {
    const primaryPath = `contacts.${groupKey}.primary`;
    const secondaryPath = `contacts.${groupKey}.secondary`;

    return (
        <CustomerSectionCard title={title} description={description}>
            <div className="flex flex-col gap-5">
                <ContactFields
                    idPrefix={`contact-${groupKey}-primary`}
                    title="Primary contact"
                    contact={group.primary}
                    errors={errors}
                    pathPrefix={primaryPath}
                    onChange={(field, value) => onChange("primary", field, value)}
                />

                <Checkbox
                    id={`contact-${groupKey}-secondary-toggle`}
                    label="Add secondary contact"
                    checked={Boolean(group.showSecondary)}
                    onChange={(event) => onToggleSecondary(event.target.checked)}
                />

                {group.showSecondary && (
                    <ContactFields
                        idPrefix={`contact-${groupKey}-secondary`}
                        title="Secondary contact"
                        contact={group.secondary}
                        errors={errors}
                        pathPrefix={secondaryPath}
                        onChange={(field, value) => onChange("secondary", field, value)}
                    />
                )}
            </div>
        </CustomerSectionCard>
    );
}
