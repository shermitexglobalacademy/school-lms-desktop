const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

functions.runWith({maxInstances: 1});

/**
 * 🔔 Reminder 1: Events within the next 24 hours
 * Runs every 3 hours to reduce load
 */
exports.sendUpcomingEventReminders = functions.pubsub
  .schedule("every 180 minutes")
  .onRun(async () => {
    const now = admin.firestore.Timestamp.now();
    const inADay = admin.firestore.Timestamp.fromMillis(
      now.toMillis() + 24 * 60 * 60 * 1000,
    );

    const eventsSnap = await admin
      .firestore()
      .collection("calendarEvents")
      .where("date", ">=", now.toDate().toISOString())
      .where("date", "<=", inADay.toDate().toISOString())
      .get();

    const events = eventsSnap.docs.map((d) => ({id: d.id, ...d.data()}));
    const users = await admin.firestore().collection("users").get();
    const notificationsRef = admin.firestore().collection("notifications");
    const batch = admin.firestore().batch();

    for (const ev of events) {
      const action = `Upcoming Event: "${ev.title}" on ${new Date(
        ev.date,
      ).toLocaleString()}`;
      users.docs.forEach((userDoc) => {
        batch.set(notificationsRef.doc(), {
          user: `${userDoc.data().role || "user"}: ${userDoc.id}`,
          action,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          image: null,
          read: false,
        });
      });
    }

    await batch.commit();
    return null;
  });

/**
 * 🔔 Reminder 2: Same-day events (within next 2 hours)
 * Runs every 30 minutes for higher precision
 */
exports.sendSameDayReminders = functions.pubsub
  .schedule("every 30 minutes")
  .onRun(async () => {
    const now = admin.firestore.Timestamp.now();
    const inTwoHours = admin.firestore.Timestamp.fromMillis(
      now.toMillis() + 2 * 60 * 60 * 1000,
    );

    const eventsSnap = await admin
      .firestore()
      .collection("calendarEvents")
      .where("date", ">=", now.toDate().toISOString())
      .where("date", "<=", inTwoHours.toDate().toISOString())
      .get();

    const events = eventsSnap.docs.map((d) => ({id: d.id, ...d.data()}));
    const users = await admin.firestore().collection("users").get();
    const notificationsRef = admin.firestore().collection("notifications");
    const batch = admin.firestore().batch();

    for (const ev of events) {
      const action = `⚠️ Event Starting Soon: "${ev.title}" at ${new Date(
        ev.date,
      ).toLocaleTimeString()}`;
      users.docs.forEach((userDoc) => {
        batch.set(notificationsRef.doc(), {
          user: `${userDoc.data().role || "user"}: ${userDoc.id}`,
          action,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          image: null,
          read: false,
        });
      });
    }

    await batch.commit();
    return null;
  });
