import { useEffect, useState } from "react";
import { getPasswordPolicy } from "../api/settingsApi";
import { DEFAULT_PASSWORD_POLICY, normalizePasswordPolicy } from "../utils/passwordPolicy";

export function usePasswordPolicy() {
    const [policy, setPolicy] = useState(DEFAULT_PASSWORD_POLICY);

    useEffect(() => {
        let active = true;

        getPasswordPolicy()
            .then((data) => {
                if (active) setPolicy(normalizePasswordPolicy(data));
            })
            .catch((error) => {
                console.log(error);
                // Keep the default policy when the settings endpoint is unavailable.
            });

        return () => {
            active = false;
        };
    }, []);

    return policy;
}
