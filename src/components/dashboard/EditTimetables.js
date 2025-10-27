import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import '../dashboardCSS/CalendarPage.css';
import {
  getFirestore, collection, addDoc, onSnapshot,
  serverTimestamp, updateDoc, deleteDoc, doc, getDoc, query, where, getDocs
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const grades = [
  'Grade R', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4',
  'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8',
  'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'
];

const rowLabels = ['REG', '1', '2', '3', '4', '5', 'BREAK', '6', '7', '8', '9', '10'];
const colLabels = ['TIME','Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// 🔔 Notification creator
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
      action = `📌 Added Timetable Entry: "${eventTitle}"`;
      break;
    case "update":
      action = `📅 Updated Timetable Entry: "${eventTitle}"`;
      break;
    case "delete":
      action = `🗑️ Deleted Timetable for ${eventTitle}`;
      break;
    default:
      action = `❓ Unknown Timetable Action: "${eventTitle}"`;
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

const capitalize = str => str.charAt(0).toUpperCase() + str.slice(1);

const EditTimetables = () => {
  const [timetables, setTimetables] = useState([]);
  const [grade, setGrade] = useState('');
  const [showTable, setShowTable] = useState(false);
  const [editMode, setEditMode] = useState(null);
  const [tableData, setTableData] = useState({});

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'timetables'), snap => {
      setTimetables(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (grade) {
      const gradeData = timetables
        .filter(t => t.grade === grade)
        .reduce((acc, e) => {
          acc[`${e.day}-${e.period}`] = { ...e };
          return acc;
        }, {});
      setTableData(gradeData);
    } else {
      setTableData({});
    }
  }, [grade, timetables]);

  const handleStartEdit = mode => {
    setShowTable(true);
    setEditMode(mode);
  };

  const handleInputChange = (day, period, value) => {
    const key = `${day}-${period}`;
    setTableData(prev => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        grade,
        day,
        period,
        subject: value,
        isActivity: /break|assembly|sports|library/i.test(value),
        timestamp: new Date()
      }
    }));
  };

  const handleSave = async () => {
    let added = 0;
    let updated = 0;

    try {
      for (let [key, entry] of Object.entries(tableData)) {
        const existing = timetables.find(
          t => t.grade === grade && t.period === entry.period && t.day === entry.day
        );

        // ADD: only add if subject is not empty and doesn't already exist
        if (editMode === 'add' && entry.subject?.trim() && !existing) {
          await addDoc(collection(db, 'timetables'), {
            ...entry,
            timestamp: serverTimestamp()
          });
          added++;
        }

        // EDIT: always allow updating, even if subject is empty
        else if (editMode === 'edit' && existing) {
          await updateDoc(doc(db, 'timetables', existing.id), {
            subject: entry.subject || '',
            isActivity: /break|assembly|sports|library/i.test(entry.subject || ''),
            timestamp: serverTimestamp()
          });
          updated++;
        }
      }

      if (added > 0) {
        await createNotification(`${grade} (${added} new entries)`, 'add');
      }
      if (updated > 0) {
        await createNotification(`${grade} (${updated} updates)`, 'update');
      }

      Swal.fire('Success', 'Timetable saved successfully.', 'success');
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Something went wrong while saving.', 'error');
    } finally {
      setEditMode(null);
    }
  };

  const handleDelete = async () => {
    const confirm = await Swal.fire({
      title: 'Confirm Delete',
      text: `Delete all timetable entries for ${grade}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete all'
    });

    if (!confirm.isConfirmed) return;

    try {
      const filtered = timetables.filter(t => t.grade === grade);
      for (let item of filtered) {
        await deleteDoc(doc(db, 'timetables', item.id));
      }

      if (filtered.length > 0) {
        await createNotification(`${grade} (${filtered.length} entries)`, 'delete');
      }

      Swal.fire('Deleted', 'All timetable entries deleted.', 'success');
      setShowTable(false);
      setEditMode(null);
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to delete timetable entries.', 'error');
    }
  };

  return (
    <div className="calendar-page-container">
      <h2 className="page-title">✏️ Manage School Timetables</h2>

      <div style={{ margin: '1rem 0' }}>
        <select value={grade} onChange={e => {
          setGrade(e.target.value);
          setShowTable(false);
          setEditMode(null);
        }}>
          <option value="">Select Grade to Manage</option>
          {grades.map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      {grade && (
        <>
          <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem' }}>
            <button className="add-event-btn" onClick={() => handleStartEdit('add')}>➕ Add Timetable</button>
            <button className="add-event-btn" onClick={() => handleStartEdit('edit')}>✏️ Edit Timetable</button>
            <button className="add-event-btn" onClick={handleDelete}>🗑️ Delete Timetable</button>
          </div>

          {['add', 'edit'].includes(editMode) && (
            <p className="blink-reminder" style={{
              textAlign: 'center',
              marginTop: '-0.5rem',
              marginBottom: '1rem',
              fontStyle: 'italic',
              fontSize: '0.9rem',
              color: '#444'
            }}>
              Please use shortcuts where necessary! 😊 Scroll at bottom to view table output after saving!
            </p>
          )}
        </>
      )}

      {grade && showTable && (
        <>
          <table className="timetable-edit-grid">
            <thead>
              <tr>
                <th>PERIOD</th>
                {rowLabels.map(label => (
                  <th
                    key={label}
                    className={`
                      ${label === 'BREAK' ? 'break-column' : ''}
                      ${label === 'REG' ? 'reg-column' : ''}
                    `}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {colLabels.map(day => (
                <tr key={day}>
                  <td><strong>{day}</strong></td>
                  {rowLabels.map(period => {
                    const key = `${day}-${period}`;
                    const entry = tableData[key];
                    return (
                      <td
                        key={key}
                        className={`
                          ${period === 'BREAK' ? 'break-column' : ''}
                          ${period === 'REG' ? 'reg-column' : ''}
                          ${!entry?.subject ? 'empty-cell' : ''}
                          ${entry?.isActivity ? 'activity-cell' : ''}
                        `}
                      >
                        {editMode ? (
                          <textarea
                            value={entry?.subject || ''}
                            onChange={e => handleInputChange(day, period, e.target.value)}
                            placeholder="Enter text"
                            style={{
                              width: '100%',
                              fontSize: '0.75rem',
                              padding: '4px',
                              border: 'none',
                              outline: 'none',
                              resize: 'none',
                              boxSizing: 'border-box',
                              backgroundColor: 'transparent',
                              textAlign: 'center',
                              whiteSpace: 'normal',
                              wordBreak: 'break-word',
                              minHeight: '30px',
                              lineHeight: '1.2',
                            }}
                          />
                        ) : (
                          entry?.subject || ''
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {editMode && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button onClick={handleSave} className="add-event-btn" style={{ padding: '0.5rem 2rem' }}>
                💾 Save Timetable
              </button>
            </div>
          )}
        </>
      )}

      <div className="event-lists">
        <h3 className="section-title">🗓️ Current Timetables</h3>
        {timetables.length === 0 ? (
          <p className="empty-message">No timetable entries added yet.</p>
        ) : (
          <>
            {Object.entries(
              timetables
                .filter(t => !grade || t.grade === grade)
                .reduce((acc, entry) => {
                  if (!acc[entry.grade]) acc[entry.grade] = {};
                  acc[entry.grade][`${entry.day}-${entry.period}`] = entry;
                  return acc;
                }, {})
            ).map(([gradeKey, data]) => (
              <div key={gradeKey} style={{ marginBottom: '2rem' }}>
                <h4 style={{ marginBottom: '0.5rem' }}>Class Timetable - 📘 {gradeKey}</h4>
                <table className="timetable-edit-grid">
                  <thead>
                    <tr>
                      <th>PERIOD</th>
                      {rowLabels.map(label => (
                        <th
                          key={label}
                          className={`
                            ${label === 'BREAK' ? 'break-column' : ''}
                            ${label === 'REG' ? 'reg-column' : ''}
                          `}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {colLabels.map(day => (
                      <tr key={day}>
                        <td><strong>{day}</strong></td>
                        {rowLabels.map(period => {
                          const key = `${day}-${period}`;
                          const entry = data[key];
                          return (
                            <td
                              key={key}
                              className={`
                                ${period === 'BREAK' ? 'break-column' : ''}
                                ${period === 'REG' ? 'reg-column' : ''}
                                ${entry?.isActivity ? 'activity-cell' : ''}
                              `}
                              style={{ textAlign: 'center', fontSize: '0.7rem', padding: '2px' }}
                            >
                              {entry?.subject || ''}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* ✅ Export Button Section */}
                <div className="export-button-container">
                  <button className="add-event-btn" onClick={() => console.log(`Exporting ${gradeKey}`)}>
                    📤 Export {gradeKey} Timetable
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default EditTimetables;
