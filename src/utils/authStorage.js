const STORAGE_KEY = "vmg.auth";

function getStorage(kind) {
    if (typeof window === "undefined") return null;
    try {
        return kind === "local" ? window.localStorage : window.sessionStorage;
    } catch {
        return null;
    }
}

function parseAuth(raw) {
    if (!raw) return null;
    try {
        const value = JSON.parse(raw);
        if (!value || typeof value.token !== "string" || !value.token) return null;
        return value;
    } catch {
        return null;
    }
}

//  Reads the persisted session. "Keep me signed in" uses localStorage;
//  otherwise the token lives in sessionStorage and disappears with the tab.

export function readStoredAuth() {
    for (const kind of ["local", "session"]) {
        const value = parseAuth(getStorage(kind)?.getItem(STORAGE_KEY));
        if (value) return { ...value, storage: kind };
    }
    return null;
}

export function getStoredToken() {
    return readStoredAuth()?.token ?? null;
}

export function saveStoredAuth({ token, user }, keepSignedIn) {
    clearStoredAuth();
    const storage = getStorage(keepSignedIn ? "local" : "session");
    storage?.setItem(STORAGE_KEY, JSON.stringify({ token, user: user ?? null }));
}

export function updateStoredAuth(patch) {
    const current = readStoredAuth();
    if (!current) return;
    const storage = getStorage(current.storage);
    storage?.setItem(
        STORAGE_KEY,
        JSON.stringify({
            token: patch.token ?? current.token,
            user: patch.user !== undefined ? patch.user : current.user ?? null,
        }),
    );
}

export function clearStoredAuth() {
    for (const kind of ["local", "session"]) {
        getStorage(kind)?.removeItem(STORAGE_KEY);
    }
}
