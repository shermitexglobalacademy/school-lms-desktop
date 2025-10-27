// AttendanceRegister.jsx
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
  query,
  addDoc,
  getDoc,
  where,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const AttendanceRegister = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [records, setRecords] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 30;

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentRecords = records.slice(indexOfFirstItem, indexOfLastItem);

  const totalPages = Math.ceil(records.length / itemsPerPage);

    // Fetch classes based on selected grade
    useEffect(() => {
    const fetchClasses = async () => {
        if (!selectedGrade) {
        setClassOptions([]);
        return;
        }

        try {
        const snapshot = await getDocs(collection(db, 'classes'));
        const filtered = snapshot.docs
            .map(doc => doc.data().name)
            .filter(name => name.startsWith(selectedGrade)); // Match by prefix
        setClassOptions(filtered);
        } catch (err) {
        console.error('Failed to fetch classes', err);
        Swal.fire('Error', 'Failed to fetch classes.', 'error');
        }
    };

    fetchClasses();
    }, [selectedGrade]);

    // Fetch students
    useEffect(() => {
        const fetchStudents = async () => {
            if (!selectedGrade) return;

            try {
            let q;

            if (selectedClass === 'Unassigned') {
                // Only fetch students with selected grade and NO class assigned
                q = query(
                collection(db, 'students'),
                where('learnerDetails.grade', '==', selectedGrade),
                where('className', '==', null)
                );
            } else if (selectedClass) {
                // Filter by grade AND class
                q = query(
                collection(db, 'students'),
                where('learnerDetails.grade', '==', selectedGrade),
                where('className', '==', selectedClass)
                );
            } else {
                // Filter by grade only
                q = query(
                collection(db, 'students'),
                where('learnerDetails.grade', '==', selectedGrade)
                );
            }

            const snapshot = await getDocs(q);
            const list = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                name: doc.data().learnerDetails?.name || '',
                surname: doc.data().learnerDetails?.surname || '',
                grade: doc.data().learnerDetails?.grade || '',
            }));

            console.log("Student doc:", list); // ✅ Console log for debugging
            setStudents(list);
            } catch (err) {
            console.error(err);
            Swal.fire('Error', 'Failed to fetch students.', 'error');
        }
    };

    fetchStudents();
    }, [selectedGrade, selectedClass]);

    // Fetch attendance records
    useEffect(() => {
        const fetchRecords = async () => {
        if (!selectedGrade || !selectedClass || !selectedDate) return;

        try {
            const selectedDateStr = new Date(selectedDate).toISOString().split('T')[0];

            const studentsSnapshot = await getDocs(
            query(
                collection(db, 'students'),
                where('learnerDetails.grade', '==', selectedGrade),
                where('className', '==', selectedClass)
            )
            );

            const records = [];

            for (const studentDoc of studentsSnapshot.docs) {
            const studentData = studentDoc.data();
            const name = studentData.learnerDetails?.name || '';
            const surname = studentData.learnerDetails?.surname || '';

            const attendanceSnapshot = await getDocs(
                collection(db, 'students', studentDoc.id, 'attendance')
            );

            attendanceSnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.date === selectedDateStr) {
                records.push({
                    id: doc.id,
                    studentId: studentDoc.id,
                    name,          
                    surname,       
                    ...data,
                });
                }
            });
            }

            console.log('✅ Attendance Records Fetched:', records);
            setRecords(records); // ✅ Feeds the summary cards
        } catch (err) {
            console.error('❌ Failed to fetch daily attendance:', err);
            Swal.fire('Error', 'Failed to fetch today\'s attendance.', 'error');
        }
    };

    fetchRecords();
    }, [selectedGrade, selectedClass, selectedDate]);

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
        if (!selectedDate || !selectedGrade || !selectedClass) {
            return Swal.fire('⚠️ Missing Info', 'Please complete all filters.', 'warning');
        }

        const entries = Object.entries(attendanceData);
        if (!entries.length) {
            return Swal.fire('⚠️ No Data', 'No attendance marked.', 'info');
        }

        try {
            for (const [studentId, data] of entries) {
            const studentRef = doc(db, 'students', studentId); // 🔗 Reference to student document
            const attendanceRef = collection(studentRef, 'attendance'); // ➕ Subcollection

            const student = students.find(s => s.id === studentId);
            const name = student?.learnerDetails?.name || '';
            const surname = student?.learnerDetails?.surname || '';

            await addDoc(attendanceRef, {
                name, // ✅ Store name
                surname, // ✅ Store surname
                status: data.status,
                note: data.note || '',
                grade: selectedGrade,
                class: selectedClass,
                date: typeof selectedDate === 'string'
                ? selectedDate
                : selectedDate.toISOString().split('T')[0],
                timestamp: serverTimestamp(),
            });

            if (student?.learnerDetails?.name) {
                await createNotification(student.learnerDetails.name);
            }
            }

            Swal.fire('✅ Saved', 'Attendance recorded.', 'success');
            setAttendanceData({});
        } catch (err) {
            console.error(err);
            Swal.fire('❌ Error', 'Failed to save attendance.', 'error');
        }
    };

    const createNotification = async (studentName) => {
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
            action: `recorded attendance for leaner ${studentName}`,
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
        doc.text('Learners Attendance Report', 14, 15);

        const data = records.map(r => ([
            `${r.name || ''} ${r.surname || ''}`.trim(),
            r.grade,
            r.class,
            r.status,
            r.note || '-',
            r.date,
        ]));

        doc.autoTable({
            head: [['Student', 'Grade', 'Class', 'Status', 'Note', 'Date']],
            body: data,
            startY: 20,
            styles: { fontSize: 8 },
        });

        doc.save('Learners_Attendance_Report.pdf');
        await createNotification('exported attendance PDF');
    };

    const countByStatus = (status) =>
    records.filter((rec) => rec.status === status).length;

    const attendancePercent = () => {
    if (!students.length) return 0;
    const attended = records.filter((rec) =>
        rec.status === 'Present' || rec.status === 'Late'
    ).length;
    return Math.round((attended / students.length) * 100);
    };

    return (
        <div className="attendance-page">
        <h2>📋 Learner Attendance Register</h2>

        <div className="attendance-filters">
        <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} />

        <select value={selectedGrade} onChange={e => setSelectedGrade(e.target.value)}>
            <option value="">Select Grade</option>
            <option value="Grade R">Grade R</option>
            <option value="Grade 1">Grade 1</option>
            <option value="Grade 2">Grade 2</option>
            <option value="Grade 3">Grade 3</option>
            <option value="Grade 4">Grade 4</option>
            <option value="Grade 5">Grade 5</option>
            <option value="Grade 6">Grade 6</option>
            <option value="Grade 7">Grade 7</option>
            <option value="Grade 8">Grade 8</option>
            <option value="Grade 9">Grade 9</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
        </select>

        <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
            <option value="">Select Class</option>
            <option value="Unassigned">Unassigned</option> {/* ✅ New Option */}
            {classOptions.map((cls, i) => (
            <option key={i} value={cls}>{cls}</option>
            ))}
        </select>
        </div>

        <div className="student-list-container">
            {Object.entries(
                students.reduce((acc, student) => {
                const group = student.className || 'Unassigned';
                if (!acc[group]) acc[group] = [];
                acc[group].push(student);
                return acc;
                }, {})
            ).map(([classLabel, groupStudents]) => (
                <div key={classLabel} className="student-group">
                <h4 style={{ marginBottom: '10px', marginTop: '20px' }}>🏫 {classLabel}</h4>
                {groupStudents.map(student => (
                    <div className="student-entry" key={student.id}>
                    <div className="student-info">
                        <FaUserCircle className="student-avatar" />
                        <span>{student.name} {student.surname}</span>
                    </div>
                    <div className="status-options">
                        {['Present', 'Absent', 'Late', 'Other'].map(status => (
                        <label key={status}>
                            <input
                            type="radio"
                            name={`status-${student.id}`}
                            checked={attendanceData[student.id]?.status === status}
                            onChange={() => handleStatusChange(student.id, status)}
                            />
                            {status}
                        </label>
                        ))}
                    </div>
                    <textarea
                        placeholder="Enter Reason if Absent/Late/Other"
                        value={attendanceData[student.id]?.note || ''}
                        onChange={e => handleNoteChange(student.id, e.target.value)}
                    />
                    </div>
                ))}
                </div>
            ))}
        </div>

        <button className="save-button" onClick={handleSave}>✅ Save Attendance</button>

        <h3>📊 Daily Summary</h3>
        {/* <button onClick={fetchRecords}>🔄 Refresh</button> */}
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
                    <th>Learner's Names</th>
                    <th>Grade</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Short Notes</th>
                    <th>Date</th>
                </tr>
                </thead>
                <tbody>
                    {currentRecords.map((r, i) => (
                        <tr key={i}>
                        <td>{r.name} {r.surname}</td>
                        <td>{r.grade}</td>
                        <td>{r.class}</td>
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
                onClick={() => {
                    window.print(); // 🖨️ Print functionality
                }}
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

export default AttendanceRegister;
