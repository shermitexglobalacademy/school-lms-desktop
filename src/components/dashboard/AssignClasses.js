import React, { useEffect, useState } from 'react';
import {
  getFirestore,
  collection,
  doc,
  updateDoc,
  getDocs,
  addDoc,
  serverTimestamp,
  deleteField,
  writeBatch,
  getDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Swal from 'sweetalert2';
import '../dashboardCSS/AssignClasses.css';

const db = getFirestore();
const auth = getAuth();

const AssignClasses = () => {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [search, setSearch] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [historyRecords, setHistoryRecords] = useState([]);

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const fullName = (student) =>
    `${student.learnerDetails?.name || ''} ${student.learnerDetails?.surname || ''}`.trim();

  const createNotification = async (learnerName, action) => {
    const user = auth.currentUser;
    if (!user) return;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';

    const usernamesQuery = query(
      collection(db, 'usernames'),
      where('email', '==', user.email)
    );
    const usernameSnapshot = await getDocs(usernamesQuery);
    let username = user.email;
    if (!usernameSnapshot.empty) username = usernameSnapshot.docs[0].id;

    try {
      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `${action} (${learnerName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error('Failed to add notification:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      const studentsSnap = await getDocs(collection(db, 'students'));
      const classesSnap = await getDocs(collection(db, 'classes'));
      setStudents(studentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setClasses(classesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!showHistory) return;
      const snap = await getDocs(query(collection(db, 'classes_history'), orderBy('removedAt', 'desc')));
      setHistoryRecords(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchHistory();
  }, [showHistory]);

  const assignToClass = async (studentId, className) => {
    const student = students.find(s => s.id === studentId);
    try {
      await updateDoc(doc(db, 'students', studentId), { className });
      await createNotification(fullName(student), `🏫 Assigned to ${className}`);
      Swal.fire('Success', 'Learner assigned to class!', 'success');
      setStudents(prev => prev.map(stu => stu.id === studentId ? { ...stu, className } : stu));
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to assign class', 'error');
    }
  };

  const removeFromClass = async (student) => {
    try {
      await addDoc(collection(db, 'classes_history'), {
        ...student,
        removedAt: serverTimestamp(),
        removedFrom: student.className || 'Unknown Class',
      });
      await updateDoc(doc(db, 'students', student.id), { className: deleteField() });
      await createNotification(fullName(student), `❌ Removed from ${student.className}`);
      Swal.fire('Removed', 'Learner removed from class and saved to history.', 'info');
      setStudents(prev => prev.map(stu => stu.id === student.id ? { ...stu, className: '' } : stu));
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to remove learner from class', 'error');
    }
  };

  const clearAllClasses = async () => {
    const confirm = await Swal.fire({
      title: 'Clear all class assignments?',
      text: 'This will remove all learners from their assigned classes.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, clear all',
    });
    if (!confirm.isConfirmed) return;

    const batch = writeBatch(db);
    const toClear = students.filter(stu => stu.className);
    toClear.forEach(student => {
      batch.update(doc(db, 'students', student.id), { className: deleteField() });
    });

    try {
      await batch.commit();
      await Promise.all(toClear.map(stu =>
        createNotification(fullName(stu), '🧹 Cleared class')
      ));
      Swal.fire('Done', 'All learners were removed from their classes.', 'success');
      setStudents(prev => prev.map(stu => ({ ...stu, className: '' })));
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to clear class assignments.', 'error');
    }
  };

  const archiveYearEnd = async () => {
    const confirm = await Swal.fire({
      title: 'Archive all learners for this year?',
      text: 'This will save all learners with this year to history and clear class assignments.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, archive',
    });
    if (!confirm.isConfirmed) return;

    const batch = writeBatch(db);
    const currentYear = new Date().getFullYear().toString();
    const learnersToArchive = students.filter(stu => stu.learnerDetails?.year === currentYear);

    try {
      for (let stu of learnersToArchive) {
        await addDoc(collection(db, 'classes_history'), {
          ...stu,
          removedAt: serverTimestamp(),
          removedFrom: stu.className || 'Unassigned',
        });
        batch.update(doc(db, 'students', stu.id), { className: deleteField() });
      }
      await batch.commit();
      await Promise.all(learnersToArchive.map(stu =>
        createNotification(fullName(stu), '🗄️ Archived Year-End')
      ));
      Swal.fire('Archived', `${learnersToArchive.length} learners archived`, 'success');
      setStudents(prev => prev.map(stu => ({ ...stu, className: '' })));
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Year-end archive failed', 'error');
    }
  };

  const availableClasses = classes.filter(cls => cls.name.startsWith(selectedGrade));
  const filteredStudents = students.filter(stu =>
    stu.learnerDetails?.grade === selectedGrade &&
    fullName(stu).toLowerCase().includes(search.toLowerCase())
  );
  const finalFiltered = selectedClass
    ? filteredStudents.filter(stu => stu.className === selectedClass)
    : filteredStudents;

  const getStudentCount = (className) =>
    students.filter(stu => stu.className === className).length;

  return (
    <div className="assign-classes-container">
        <div className="assign-classes-card"> {/* NEW WRAPPER */}
      <h1 className="subjects-header">Assign Learners to Classes</h1>

      <div className="assign-controls">
        <label>Select Grade:</label>
        <select value={selectedGrade} onChange={e => {
          setSelectedGrade(e.target.value);
          setSelectedClass('');
        }}>
          <option value="">-- Select Grade --</option>
          <option value="Grade R">Grade R</option>
          {[...Array(12)].map((_, i) => (
            <option key={i} value={`Grade ${i + 1}`}>Grade {i + 1}</option>
          ))}
        </select>

        {selectedGrade && (
          <>
            <label>Filter by Class:</label>
            <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
              <option value="">-- All Classes --</option>
              {availableClasses.map(cls => (
                <option key={cls.id} value={cls.name}>{cls.name}</option>
              ))}
            </select>
          </>
        )}

        <input
          type="text"
          placeholder="Search learners..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {availableClasses.length > 0 && (
        <div className="class-counts">
          <h4>Class Stats</h4>
          {availableClasses.map(cls => (
            <div key={cls.id}>{cls.name}: {getStudentCount(cls.name)} students</div>
          ))}
        </div>
      )}

      {selectedGrade && (
        finalFiltered.length > 0 ? (
          <div className="assign-student-list">
            {finalFiltered.map(student => (
              <div className="assign-student-card" key={student.id}>
                <strong>{fullName(student)}</strong>
                <p>Grade: {student.learnerDetails?.grade}</p>
                <p>Year: {student.learnerDetails?.year}</p>
                <p>Current Class: {student.className || 'Unassigned'}</p>

                <label>Assign to Class:</label>
                <select
                  value={student.className || ''}
                  onChange={e => assignToClass(student.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {availableClasses.map(cls => (
                    <option key={cls.id} value={cls.name}>{cls.name}</option>
                  ))}
                </select>

                {student.className && (
                  <button className="remove-btn" onClick={() => removeFromClass(student)}>
                    Remove from Class
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p>No learners found for {selectedGrade} {selectedClass && `in ${selectedClass}`}</p>
        )
      )}

      {selectedGrade && (
        <div className="assign-actions">
          <button className="export-btn">📤 Export List</button>
          <button className="clear-btn" onClick={clearAllClasses}>🧹 Clear All Class Assignments</button>
          <button className="archive-btn" onClick={archiveYearEnd}>🗄️ Archive Year-End</button>
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <button onClick={() => setShowHistory(prev => !prev)}>
          {showHistory ? 'Hide' : 'Show'} Archived Learners
        </button>

        {showHistory && (
          <table className="history-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Grade</th>
                <th>Class</th>
                <th>Year</th>
                <th>Removed</th>
              </tr>
            </thead>
            <tbody>
              {historyRecords.map((h) => (
                <tr key={h.id}>
                  <td>{`${h.learnerDetails?.name || ''} ${h.learnerDetails?.surname || ''}`}</td>
                  <td>{h.learnerDetails?.grade}</td>
                  <td>{h.removedFrom}</td>
                  <td>{h.learnerDetails?.year}</td>
                  <td>{h.removedAt?.toDate?.().toLocaleString?.()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      </div>
    </div>
  );
};

export default AssignClasses;
