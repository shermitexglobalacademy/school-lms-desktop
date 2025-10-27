import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { FaUserCircle } from 'react-icons/fa';
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  updateDoc,
  getDoc,
  query,
  where,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import '../dashboardCSS/AssignSubjects.css';

const db = getFirestore();
const auth = getAuth();

const AssignSubjects = () => {
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  useEffect(() => {
    const fetchTeachers = async () => {
      const snapshot = await getDocs(collection(db, 'teachers'));
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const initialAssignments = {};
      data.forEach((teacher) => {
        initialAssignments[teacher.id] = teacher.professionalInfo?.classSubjectAssignments || [];
      });

      setTeachers(data);
      setAssignments(initialAssignments);
      setLoading(false);
    };

    fetchTeachers();
  }, []);

  const handleAssignmentChange = (e, teacherId, index) => {
    const { name, value } = e.target;
    const updated = [...assignments[teacherId]];
    updated[index][name] = value;
    setAssignments((prev) => ({
      ...prev,
      [teacherId]: updated,
    }));
  };

  const handleAddAssignment = (teacherId) => {
    setAssignments((prev) => ({
      ...prev,
      [teacherId]: [...(prev[teacherId] || []), { grade: '', subjects: '' }],
    }));
  };

  const handleSaveAssignments = async (teacherId, teacherName) => {
    try {
      await updateDoc(doc(db, 'teachers', teacherId), {
        'professionalInfo.classSubjectAssignments': assignments[teacherId],
      });

      await createNotification(teacherName, true);

      Swal.fire('✅ Success', 'Class & Subject assignments saved!', 'success');
    } catch (error) {
      Swal.fire('❌ Error', 'Could not save assignments. Try again.', 'error');
    }
  };

  const createNotification = async (teacherName, isEditing = true) => {
    const user = auth.currentUser;
    if (!user) return;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';

    let username = 'Unknown User';
    try {
      const usernamesQuery = query(collection(db, 'usernames'), where('email', '==', user.email));
      const usernameSnapshot = await getDocs(usernamesQuery);
      if (!usernameSnapshot.empty) {
        username = usernameSnapshot.docs[0].id;
      } else if (user.displayName) {
        username = user.displayName;
      } else {
        username = user.email;
      }
    } catch {
      username = user.displayName || user.email || 'Unknown User';
    }

    const action = isEditing
      ? `updated subject assignment for teacher (${teacherName})`
      : `added new subject assignment for teacher (${teacherName})`;

    await addDoc(collection(db, 'notifications'), {
      user: `${capitalize(role)}: ${username}`,
      action,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false,
    });
  };

  const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

  if (loading) return <div>Loading teachers...</div>;

  return (
    <div className="page-container">
      <h2>📚 Assign Subjects to Teachers</h2>

      <div className="teacher-details-search-container">
        <input
          type="text"
          placeholder="Search by teacher name..."
          className="search-input"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setActiveSearch('');
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        />

        {activeSearch && (
          <button
            onClick={() => {
              setActiveSearch('');
              setSearchTerm('');
            }}
            className="clear-filter-btn"
          >
            Clear Filter
          </button>
        )}

        {showSuggestions && searchTerm && (
          <ul className="teacher-details-suggestion-list">
            {teachers
              .filter((teacher) => {
                const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.toLowerCase();
                return fullName.includes(searchTerm.toLowerCase());
              })
              .slice(0, 5)
              .map((teacher, index) => {
                const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`;
                return (
                  <li
                    key={index}
                    onClick={() => {
                      setSearchTerm(fullName);
                      setActiveSearch(fullName);
                      setShowSuggestions(false);
                      setSelectedEmployee(teacher);
                    }}
                    className="suggestion-item"
                  >
                    <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                    {fullName} – {teacher.personalDetails?.fullId}
                  </li>
                );
              })}
            {teachers.filter((teacher) => {
              const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.toLowerCase();
              return fullName.includes(searchTerm.toLowerCase());
            }).length === 0 && (
              <li className="no-match">No matches found</li>
            )}
          </ul>
        )}
      </div>

      {teachers
        .filter((teacher) => {
          const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.toLowerCase();
          return fullName.includes(searchTerm.toLowerCase());
        })
        .map((teacher) => (
        <div key={teacher.id} className="teacher-card">
          <h3 className="teacher-name">
            <span className="user-icon">
              <FaUserCircle />
            </span>
            {teacher.personalDetails?.firstName || 'N/A'} {teacher.personalDetails?.lastName || ''}
          </h3>

          {assignments[teacher.id]?.map((item, index) => (
            <div className="two-column" key={index}>
              <div className="field-wrapper">
                <label className="field-label">Assign A Grade:</label>
                <select
                  name="grade"
                  value={item.grade}
                  onChange={(e) => handleAssignmentChange(e, teacher.id, index)}
                  className="full-input"
                >
                  <option value="">Select Grade</option>
                  {Array.from({ length: 13 }, (_, i) =>
                    i === 0 ? 'Grade R' : `Grade ${i}`
                  ).map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-wrapper">
                <label className="field-label">Assign Subjects:</label>
                <input
                  type="text"
                  name="subjects"
                  placeholder="e.g., Mathematics, English"
                  value={item.subjects}
                  onChange={(e) => handleAssignmentChange(e, teacher.id, index)}
                  className="full-input"
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            className="add-btn"
            onClick={() => handleAddAssignment(teacher.id)}
          >
            + Add Another Assignment
          </button>

          <div style={{ textAlign: 'center', marginTop: '10px' }}>
            <button
              type="button"
              className="save-btn"
              onClick={() =>
                handleSaveAssignments(
                  teacher.id,
                  `${teacher.personalDetails?.firstName || 'Unknown'} ${teacher.personalDetails?.lastName || ''}`
                )
              }
            >
              💾 Save Assignments
            </button>
          </div>

          <hr />
        </div>
      ))}
    </div>
  );
};

export default AssignSubjects;
