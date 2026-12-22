// Live server events for pages. NotificationsProvider holds the one stream
// connection and passes truck positions on here:
//   liveEvents.addEventListener("location", ({ detail }) => …) // { bookingId, position }
export const liveEvents = new EventTarget();
