/* global importScripts, firebase */
// Shows VMG notifications while the admin tab is closed or in the background.
// The Firebase config comes from the URL this worker is registered with
// (src/utils/webPush.js), because service workers cannot read .env.
// Keep the version below the same as "firebase" in package.json.

// Open the related page when a notification is clicked. Registered before
// Firebase so it runs first; Firebase only opens https links by itself.
self.addEventListener("notificationclick", (event) => {
    const link = event.notification?.data?.FCM_MSG?.data?.link;
    if (!link) return;
    event.stopImmediatePropagation();
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
            const tab = tabs.find((client) => new URL(client.url).origin === self.location.origin);
            if (tab && "navigate" in tab) return tab.navigate(link).then((opened) => opened?.focus());
            return self.clients.openWindow(link);
        }),
    );
});

importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

firebase.initializeApp(Object.fromEntries(new URL(self.location.href).searchParams));
firebase.messaging();
