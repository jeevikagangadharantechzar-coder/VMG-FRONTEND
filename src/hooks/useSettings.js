import { useCallback, useEffect, useRef, useState } from "react";
import { createSetting, getGroupedSettings, getSettings, updateSettings, } from "../api/settingsApi";
import { SETTINGS_META, settingValueType } from "../utils/settings";

async function fetchSettings() {
    const [grouped, settingRows] = await Promise.all([
        getGroupedSettings(),
        getSettings(),
    ]);

    const values = {};
    Object.values(grouped ?? {}).forEach((group) => {
        Object.assign(values, group);
    });

    return { values, rows: settingRows ?? [] };
}

export function useSettings() {
    const [values, setValues] = useState({});
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const rowsRef = useRef([]);

    const apply = useCallback((payload) => {
        rowsRef.current = payload.rows;
        setRows(payload.rows);
        setValues(payload.values);
        setError("");
    }, []);

    useEffect(() => {
        let active = true;

        fetchSettings()
            .then((payload) => {
                if (active) apply(payload);
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message || "Unable to load settings.");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [apply]);

    const reload = useCallback(async () => {
        try {
            apply(await fetchSettings());
        } catch (requestError) {
            setError(requestError.message || "Unable to load settings.");
        }
    }, [apply]);

    const save = useCallback(
        async (updates) => {
            const existing = new Set(rowsRef.current.map((row) => row.key));
            const missing = Object.keys(updates).filter((key) => !existing.has(key));

            for (const key of missing) {
                const meta = SETTINGS_META[key] ?? {
                    group: key.split(".")[0],
                    label: key,
                };
                try {
                    await createSetting({
                        key,
                        value: updates[key],
                        type: settingValueType(updates[key]),
                        group: meta.group,
                        label: meta.label,
                        isPublic: false,
                    });
                } catch (createError) {
                    if (createError.status !== 409) throw createError;
                }
            }

            await updateSettings(updates);
            apply(await fetchSettings());
        },
        [apply],
    );

    return { values, rows, loading, error, reload, save };
}