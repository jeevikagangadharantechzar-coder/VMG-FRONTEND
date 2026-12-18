import { deleteToken, getToken, onMessage } from "firebase/messaging";
import { registerDevice, removeDevice } from "../api/notificationsApi";
import { firebaseConfig, getFirebaseMessaging, VAPID_KEY } from "../config/firebase";

const TOKEN_KEY = "vmg.pushToken";

function registerWorker() {
    const params = new URLSearchParams(firebaseConfig);
    return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`);
}

//  Registers this browser for push notifications.
//  ask = true shows the browser's permission prompt, so only pass it from a click.
//  Returns "granted" | "default" | "denied" | "unsupported".
export async function enablePush({ ask = false } = {}) {
    const messaging = await getFirebaseMessaging();
    if (!messaging || !("Notification" in window) || !("serviceWorker" in navigator)) {
        return "unsupported";
    }

    let permission = Notification.permission;
    if (permission === "default" && ask) permission = await Notification.requestPermission();
    if (permission !== "granted") return permission;

    const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: await registerWorker(),
    });
    if (token) {
        await registerDevice(token);
        localStorage.setItem(TOKEN_KEY, token);
    }
    return "granted";
}

//  On logout: stop pushes for this browser. Runs before the session token is
//  cleared, because removing the device needs it.
export async function disablePush() {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    localStorage.removeItem(TOKEN_KEY);
    await removeDevice(token).catch(() => {});
    const messaging = await getFirebaseMessaging();
    if (messaging) await deleteToken(messaging).catch(() => {});
}

//  Pushes that arrive while the tab is open and focused (the browser shows
//  nothing itself in that case). Resolves to an unsubscribe function.
export async function onForegroundMessage(handler) {
    const messaging = await getFirebaseMessaging();
    return messaging ? onMessage(messaging, handler) : () => {};
}
