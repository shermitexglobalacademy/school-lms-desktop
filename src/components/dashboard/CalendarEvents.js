import React, { useState, useEffect } from 'react';
import ReactCalendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import '../dashboardCSS/CalendarPage.css';
import Swal from 'sweetalert2';
import {
  getFirestore, collection, addDoc, getDocs, deleteDoc, doc,
  onSnapshot, serverTimestamp, setDoc, query, where, getDoc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const CalendarEvents = ({ onBack }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [viewMode, setViewMode] = useState('month');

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

    // 🟨 Advisory Notice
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

    // ✅ Confirmation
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

  const editEvent = async (ev) => {
    const { value: title } = await Swal.fire({
      title: "Edit Title",
      input: "text",
      inputValue: ev.title,
      showCancelButton: true,
    });
    if (!title) return;

    const { value: desc } = await Swal.fire({
      title: "Description",
      input: "textarea",
      inputValue: ev.description,
      showCancelButton: true,
    });
    if (desc === null) return;

    const { value: reason } = await Swal.fire({
      title: "Enter Reason for Update",
      input: "textarea",
      inputPlaceholder: "Why are you updating this event?",
      inputAttributes: { required: true },
      showCancelButton: true,
      confirmButtonText: "Submit",
      cancelButtonText: "Cancel",
      preConfirm: (value) => {
        if (!value) {
          Swal.showValidationMessage("Reason is required.");
          return false;
        }
        return true;
      },
    });
    if (!reason) return;

    const preConfirm = await Swal.fire({
      icon: "info",
      title: "Important Reminder",
      html: `<p>Before updating, confirm all stakeholders have been informed.</p>`,
      showCancelButton: true,
      confirmButtonText: "Acknowledged",
      cancelButtonText: "Cancel",
    });
    if (!preConfirm.isConfirmed) return;

    const confirm = await Swal.fire({
      title: `Are you sure you want to update the event "${title}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, I agree",
      cancelButtonText: "No, review",
    });
    if (!confirm.isConfirmed) return;

    await setDoc(doc(db, "calendarEvents", ev.id), {
      ...ev,
      title,
      description: desc,
      reason: `Update Reason: ${reason}`,
    });

    await createNotification(title, "update");
    Swal.fire("Updated!", "", "success");
  };

  const handleDateChange = async (value) => {
    const date = Array.isArray(value) ? value[0] : value;
    setSelectedDate(date);

    const ev = events.find(
      (e) => new Date(e.date).toDateString() === date.toDateString()
    );
    if (!ev) return;

    const res = await Swal.fire({
      title: ev.title,
      input: "textarea",
      inputLabel: "Description",
      inputValue: ev.description,
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: "Delete",
      denyButtonText: "Edit",
    });

    if (res.isConfirmed) {
      // ✅ Ask for reason first
      const { value: reason } = await Swal.fire({
        title: "Enter Reason for Deletion",
        input: "textarea",
        inputPlaceholder: "Why are you deleting this event?",
        inputAttributes: { required: true },
        showCancelButton: true,
        confirmButtonText: "Submit",
        cancelButtonText: "Cancel",
        preConfirm: (value) => {
          if (!value) {
            Swal.showValidationMessage("Reason is required.");
            return false;
          }
          return true;
        },
      });
      if (!reason) return;

      // 🟨 Advisory Notice
      const preConfirm = await Swal.fire({
        icon: "warning",
        title: "Deletion Caution",
        html: `
          <p>Deleting an event is permanent and may affect others relying on it.</p>
          <p>Ensure you have the proper authorization before proceeding.</p>
        `,
        showCancelButton: true,
        confirmButtonText: "I Understand",
        cancelButtonText: "Cancel",
      });
      if (!preConfirm.isConfirmed) return;

      // ✅ Final Confirmation
      const confirm = await Swal.fire({
        title: `Are you sure you want to delete the event "${ev.title}"?`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, I agree",
        cancelButtonText: "No, review",
      });
      if (!confirm.isConfirmed) return;

      // 🗑️ Delete the event
      await deleteDoc(doc(db, "calendarEvents", ev.id));
      await createNotification(ev.title, "delete");

      // 📘 Log deletion reason in a separate collection
      await addDoc(collection(db, "eventChangeLogs"), {
        eventId: ev.id,
        eventTitle: ev.title,
        action: "delete",
        reason,
        user: auth.currentUser?.email || "unknown",
        timestamp: serverTimestamp(),
      });

      Swal.fire("Deleted", "", "success");
    } else if (res.isDenied) {
      await editEvent(ev);
    }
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

    // ✅ Proper switch to avoid fallbacks
    let action = "";
    switch (actionType) {
      case "add":
        action = `📌 Added Event: "${eventTitle}"`;
        break;
      case "update":
        action = `📅 Updated Event: "${eventTitle}"`;
        break;
      case "delete":
        action = `🗑️ Deleted Event: "${eventTitle}"`;
        break;
      default:
        action = `❓ Unknown Action Type: "${eventTitle}"`; // helpful for debugging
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

  const tileContent = ({ date, view }) => {
    if (view !== 'month') return null;
    const ev = events.find(e => new Date(e.date).toDateString() === date.toDateString());
    return ev ? <div className="event-indicator">{ev.title}</div> : null;
  };

  const tileClassName = ({ date, view }) =>
    view === 'month' && events.some(e => new Date(e.date).toDateString() === date.toDateString())
      ? 'highlight' : null;

  const upcoming = events.filter(e => new Date(e.date) >= new Date()).sort((a,b) => new Date(a.date)-new Date(b.date));
  const past = events.filter(e => new Date(e.date) < new Date()).sort((a,b) => new Date(b.date)-new Date(a.date));

  return (
    <div className="calendar-page-container">
      {onBack && <button onClick={onBack} className="back-btn">← Back to List</button>}
      <h2>📅 School Calendar - Shermitex Global</h2>
      <div className="calendar-wrapper">
        <ReactCalendar
          onChange={handleDateChange}
          value={selectedDate}
          view={viewMode}
          selectRange={false}
          tileContent={tileContent}
          tileClassName={tileClassName}
          onViewChange={({ view }) => setViewMode(view)}
        />
      </div>
      <div className="calendar-actions">
        <button className="add-event-btn" onClick={addEvent}>➕ Add Event | Activity</button>
      </div>
      <div className="selected-info">
        <p>Selected Date: <strong>{selectedDate.toDateString()}</strong></p>
      </div>
      <div className="event-lists">
        <h3>Upcoming Events</h3>
        {upcoming.map(e => <p key={e.id}>{new Date(e.date).toLocaleDateString()} – {e.title}</p>)}
        <h3>Previous Events</h3>
        {past.map(e => <p key={e.id}>{new Date(e.date).toLocaleDateString()} – {e.title}</p>)}
      </div>
    </div>
  );
};

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export default CalendarEvents;
