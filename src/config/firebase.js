import { initializeApp } from "firebase/app";
import { getMessaging, isSupported } from "firebase/messaging";

//  Firebase web app (Firebase console > Project settings > General > Your apps > Web).
//  These values only identify the project, so they are safe in the frontend; the
//  private key that sends notifications stays in the backend .env.
export const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

//  Project settings > Cloud Messaging > Web Push certificates.
export const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

const configured = Boolean(VAPID_KEY && Object.values(firebaseConfig).every(Boolean));
let messagingPromise = null;

//  Resolves to null when Firebase is not configured or the browser has no push
//  support. The bell still works then (it polls the API).
export function getFirebaseMessaging() {
    if (!configured) return Promise.resolve(null);
    messagingPromise ??= isSupported()
        .then((ok) => (ok ? getMessaging(initializeApp(firebaseConfig)) : null))
        .catch(() => null);
    return messagingPromise;
}
