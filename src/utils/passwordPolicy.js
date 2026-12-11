export const DEFAULT_PASSWORD_POLICY = {
    minLength: 8,
    requireUppercase: true,
    requireNumber: true,
    requireSymbol: false,
};

export function normalizePasswordPolicy(policy) {
    if (!policy || typeof policy !== "object") return DEFAULT_PASSWORD_POLICY;
    return {
        minLength: Number(policy.minLength) || DEFAULT_PASSWORD_POLICY.minLength,
        requireUppercase: policy.requireUppercase ?? DEFAULT_PASSWORD_POLICY.requireUppercase,
        requireNumber: policy.requireNumber ?? DEFAULT_PASSWORD_POLICY.requireNumber,
        requireSymbol: policy.requireSymbol ?? DEFAULT_PASSWORD_POLICY.requireSymbol,
    };
}

// Returns the individual rules with a live "met" flag for the checklist UI.
export function getPasswordChecks(password, policy = DEFAULT_PASSWORD_POLICY) {
    const rules = normalizePasswordPolicy(policy);
    const value = password ?? "";
    const checks = [
        {
            key: "length",
            label: `At least ${rules.minLength} characters`,
            met: value.length >= rules.minLength,
        },
    ];

    if (rules.requireUppercase) {
        checks.push({
            key: "uppercase",
            label: "One uppercase letter",
            met: /[A-Z]/.test(value),
        });
    }
    if (rules.requireNumber) {
        checks.push({
            key: "number",
            label: "One number",
            met: /[0-9]/.test(value),
        });
    }
    if (rules.requireSymbol) {
        checks.push({
            key: "symbol",
            label: "One symbol",
            met: /[^A-Za-z0-9]/.test(value),
        });
    }

    return checks;
}

export function isPasswordValid(password, policy = DEFAULT_PASSWORD_POLICY) {
    return getPasswordChecks(password, policy).every((check) => check.met);
}

export function describePasswordPolicy(policy = DEFAULT_PASSWORD_POLICY) {
    return getPasswordChecks("", policy).map((check) => check.label.toLowerCase());
}
