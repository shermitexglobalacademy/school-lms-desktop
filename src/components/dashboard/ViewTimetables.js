import React, { useEffect, useState } from 'react';
import '../dashboardCSS/CalendarPage.css';
import {
  getFirestore,
  collection,
  onSnapshot
} from 'firebase/firestore';

const db = getFirestore();

const rowLabels = ['REG', '1', '2', '3', '4', '5', 'BREAK', '6', '7', '8', '9', '10'];
const colLabels = ['TIME', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ViewTimetables = () => {
  const [timetables, setTimetables] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'timetables'), snap => {
      setTimetables(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  return (
    <div className="calendar-page-container">
      <div className="event-lists">
        <h3 className="section-title">🗓️ Current Timetables</h3>
        {timetables.length === 0 ? (
          <p className="empty-message">No timetable entries added yet.</p>
        ) : (
          <>
            {Object.entries(
              timetables.reduce((acc, entry) => {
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

export default ViewTimetables;
