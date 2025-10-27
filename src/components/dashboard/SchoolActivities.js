import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import '../dashboardCSS/CalendarPage.css';
import {
  getFirestore, collection, addDoc, onSnapshot, serverTimestamp,
  getDoc, query, where, getDocs, doc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const SchoolActivities = ({ onBack }) => {
  const [events, setEvents] = useState([]);
  const [selectedDate] = useState(new Date()); // we use today by default

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'calendarEvents'), snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setEvents(data);
    });
    return () => unsub();
  }, []);

  const addEvent = async () => {
    const { value: title } = await Swal.fire({
      title: "Event Title",
      input: "text",
      inputPlaceholder: "e.g., Parent Meeting , And Include Event Time",
      showCancelButton: true,
    });
    if (!title) return;

    const { value: desc } = await Swal.fire({
      title: "Description",
      input: "textarea",
      inputPlaceholder: "Optional details",
      showCancelButton: true,
    });
    if (desc === null) return;

    const preConfirm = await Swal.fire({
      icon: "info",
      title: "Consultation Required",
      html: `
        <p>Before adding a new event, please consult with the school principal or front office manager.</p>
        <p>Unapproved events may be rejected or removed later.</p>
      `,
      showCancelButton: true,
      confirmButtonText: "Already Consulted",
      cancelButtonText: "Cancel",
    });
    if (!preConfirm.isConfirmed) return;

    const confirm = await Swal.fire({
      title: `Are you sure you want to add the event "${title}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, I agree",
      cancelButtonText: "No, review",
    });
    if (!confirm.isConfirmed) return;

    const newEv = {
      title,
      description: desc || "",
      date: selectedDate.toISOString(),
      timestamp: serverTimestamp(),
    };

    await addDoc(collection(db, "calendarEvents"), newEv);
    await createNotification(title, "add");
    Swal.fire("Added!", "", "success");
  };

  const createNotification = async (eventTitle, actionType) => {
    const user = auth.currentUser;
    if (!user) return;

    const userDocSnap = await getDoc(doc(db, "users", user.uid));
    const role = userDocSnap.exists() ? userDocSnap.data()?.role : "user";

    let username = "Unknown User";
    try {
      const usernamesQuery = query(
        collection(db, "usernames"),
        where("email", "==", user.email)
      );
      const usernameSnapshot = await getDocs(usernamesQuery);
      if (!usernameSnapshot.empty) {
        username = usernameSnapshot.docs[0].id;
      } else if (user.displayName) {
        username = user.displayName;
      } else {
        username = user.email;
      }
    } catch {
      username = user.displayName || user.email || "Unknown User";
    }

    let action = "";
    switch (actionType) {
      case "add":
        action = `📌 Added Event: "${eventTitle}"`;
        break;
      default:
        action = `❓ Unknown Action Type: "${eventTitle}"`;
        break;
    }

    await addDoc(collection(db, "notifications"), {
      user: `${capitalize(role)}: ${username}`,
      action,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false,
    });
  };

  const capitalize = (str) =>
    str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

  const upcoming = events
    .filter(e => new Date(e.date) >= new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const past = events
    .filter(e => new Date(e.date) < new Date())
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="calendar-page-container">
      {onBack && <button onClick={onBack} className="back-btn">← Back</button>}
      <h2 className="page-title">🏫 School Activities - Shermitex Global</h2>

      <div className="calendar-actions">
        <button className="add-event-btn" onClick={addEvent}>
          ➕ Add Event | Activity
        </button>
      </div>

      <div className="event-lists">
        <h3 className="section-title">📌 Upcoming Activities</h3>
        <div className="activity-section">
          {upcoming.length === 0 ? (
            <p className="empty-message">No upcoming activities.</p>
          ) : (
            upcoming.map(e => (
              <div key={e.id} className="activity-card">
                <p className="activity-title">
                  <strong>{new Date(e.date).toLocaleDateString()}</strong> — {e.title}
                </p>
                {e.description && <p className="activity-desc">{e.description}</p>}
              </div>
            ))
          )}
        </div>

        <h3 className="section-title">📚 Past Activities</h3>
        <div className="activity-section">
          {past.length === 0 ? (
            <p className="empty-message">No past activities.</p>
          ) : (
            past.map(e => (
              <div key={e.id} className="activity-card past">
                <p className="activity-title">
                  <strong>{new Date(e.date).toLocaleDateString()}</strong> — {e.title}
                </p>
                {e.description && <p className="activity-desc">{e.description}</p>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SchoolActivities;
