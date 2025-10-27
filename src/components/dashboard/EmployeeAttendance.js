// EmployeeAttendance.jsx
import React, { useEffect, useState } from 'react';
import "../dashboardCSS/AttendanceRegister.css";
import { FaUserCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  doc,
  serverTimestamp,
  getDoc,
  query,
  where,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const EmployeeAttendance = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [employees, setEmployees] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [records, setRecords] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentRecords = records.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(records.length / itemsPerPage);

  useEffect(() => {
    if (!selectedDate) return;

    const fetchEmployees = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'employees'));
        const list = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            name: data.personalDetails?.firstName || '',
            surname: data.personalDetails?.lastName || '',
          };
        });
        setEmployees(list);
      } catch (err) {
        console.error(err);
        Swal.fire('Error', 'Failed to fetch employees.', 'error');
      }
    };

    fetchEmployees();
  }, [selectedDate]);

  useEffect(() => {
    const fetchRecords = async () => {
      if (!selectedDate) return;
      try {
        const selectedDateStr = new Date(selectedDate).toISOString().split('T')[0];
        const employeeSnapshot = await getDocs(collection(db, 'employees'));
        const records = [];

        for (const empDoc of employeeSnapshot.docs) {
          const empData = empDoc.data();
          const attendanceSnapshot = await getDocs(
            collection(db, 'employees', empDoc.id, 'attendance')
          );

          attendanceSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.date === selectedDateStr) {
              records.push({
                id: doc.id,
                employeeId: empDoc.id,
                name: empData.name,
                surname: empData.surname,
                ...data,
              });
            }
          });
        }

        setRecords(records);
      } catch (err) {
        console.error('Failed to fetch attendance records', err);
        Swal.fire('Error', 'Failed to fetch attendance.', 'error');
      }
    };

    fetchRecords();
  }, [selectedDate]);

  const handleStatusChange = (id, status) => {
    setAttendanceData(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        status,
      },
    }));
  };

  const handleNoteChange = (id, note) => {
    setAttendanceData(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        note,
      },
    }));
  };

  const handleSave = async () => {
    if (!selectedDate) {
      return Swal.fire('⚠️ Missing Date', 'Please select a date.', 'warning');
    }

    const entries = Object.entries(attendanceData);
    if (!entries.length) {
      return Swal.fire('⚠️ No Data', 'No attendance marked.', 'info');
    }

    try {
      for (const [employeeId, data] of entries) {
        const employeeRef = doc(db, 'employees', employeeId);
        const attendanceRef = collection(employeeRef, 'attendance');
        const employee = employees.find(e => e.id === employeeId);
        const name = employee?.name || '';
        const surname = employee?.surname || '';

        await addDoc(attendanceRef, {
          name,
          surname,
          status: data.status,
          note: data.note || '',
          date: typeof selectedDate === 'string'
            ? selectedDate
            : selectedDate.toISOString().split('T')[0],
          timestamp: serverTimestamp(),
        });

        if (name) await createNotification(name);
      }

      Swal.fire('✅ Saved', 'Attendance recorded.', 'success');
      setAttendanceData({});
    } catch (err) {
      console.error(err);
      Swal.fire('❌ Error', 'Failed to save attendance.', 'error');
    }
  };

  const createNotification = async (employeeName) => {
    const user = auth.currentUser;
    if (!user) return;

    let username = 'Unknown';
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const role = userDoc.exists() ? userDoc.data()?.role : 'user';
      const q = query(collection(db, 'usernames'), where('email', '==', user.email));
      const snap = await getDocs(q);
      if (!snap.empty) username = snap.docs[0].id;
      else username = user.displayName || user.email;

      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `recorded attendance for employee ${employeeName}`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (e) {
      console.warn('Notification error:', e);
    }
  };

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  const exportToPDF = async () => {
    const { value: pwd } = await Swal.fire({
      title: 'Enter admin password to export',
      input: 'password',
      inputPlaceholder: 'Password',
      showCancelButton: true,
      inputAttributes: { autocapitalize: 'off' },
    });

    if (pwd !== 'chantel@22') return Swal.fire('Wrong password', '', 'error');

    const confirm = await Swal.fire({
      icon: 'question',
      title: 'Export Attendance Report?',
      text: 'This will generate a PDF for the currently visible records.',
      showCancelButton: true,
      confirmButtonText: 'Export',
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Employee Attendance Report', 14, 15);

    const data = records.map(r => ([
      `${r.name || ''} ${r.surname || ''}`.trim(),
      r.status,
      r.note || '-',
      r.date,
    ]));

    doc.autoTable({
      head: [['Employee', 'Status', 'Note', 'Date']],
      body: data,
      startY: 20,
      styles: { fontSize: 8 },
    });

    doc.save('employees_attendance_report.pdf');
    await createNotification('exported employee attendance PDF');
  };

  const countByStatus = (status) => records.filter((rec) => rec.status === status).length;

  const attendancePercent = () => {
    if (!employees.length) return 0;
    const attended = records.filter((rec) =>
      rec.status === 'Present' || rec.status === 'Late'
    ).length;
    return Math.round((attended / employees.length) * 100);
  };

  return (
    <div className="attendance-page">
      <h2>📋 Employee Attendance Register</h2>

      <div className="attendance-filters">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
        />
      </div>

      <div className="student-list-container">
        {employees.map(emp => (
          <div className="student-entry" key={emp.id}>
            <div className="student-info">
              <FaUserCircle className="student-avatar" />
              <span>{emp.name} {emp.surname}</span>
            </div>
            <div className="status-options">
              {['Present', 'Absent', 'Late', 'Other'].map(status => (
                <label key={status}>
                  <input
                    type="radio"
                    name={`status-${emp.id}`}
                    checked={attendanceData[emp.id]?.status === status}
                    onChange={() => handleStatusChange(emp.id, status)}
                  />
                  {status}
                </label>
              ))}
            </div>
            <textarea
              placeholder="Enter Reason if Absent/Late/Other"
              value={attendanceData[emp.id]?.note || ''}
              onChange={e => handleNoteChange(emp.id, e.target.value)}
            />
          </div>
        ))}
      </div>

      <button className="save-button" onClick={handleSave}>✅ Save Attendance</button>

      <h3>📊 Daily Summary</h3>
      <div className="summary-cards">
        <div className="summary-card">Present: {countByStatus('Present')}</div>
        <div className="summary-card">Absent: {countByStatus('Absent')}</div>
        <div className="summary-card">Late: {countByStatus('Late')}</div>
        <div className="summary-card">Attendance: {attendancePercent()}%</div>
      </div>

      <h3>📅 Attendance History</h3>
      <div className="history-table">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Status</th>
              <th>Note</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {currentRecords.map((r, i) => (
              <tr key={i}>
                <td>{r.name} {r.surname}</td>
                <td>{r.status}</td>
                <td>{r.note}</td>
                <td>{r.date}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pagination-controls">
          <button
            onClick={() => setCurrentPage(prev => prev - 1)}
            disabled={currentPage === 1}
          >
            ⬅️ Previous
          </button>

          <span>Page {currentPage} of {totalPages}</span>

          <button
            onClick={() => setCurrentPage(prev => prev + 1)}
            disabled={currentPage === totalPages}
          >
            Next ➡️
          </button>
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: "15px" }}>
        <div style={{ display: "inline-flex", gap: "10px" }}>
          <button
            className="edit-button"
            style={{ width: "160px", height: "36px" }}
            onClick={() => window.print()}
          >
            🖨️ Print Data
          </button>

          <button
            className="edit-button"
            style={{ width: "160px", height: "36px" }}
            onClick={exportToPDF}
          >
            📄 Export To PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeAttendance;