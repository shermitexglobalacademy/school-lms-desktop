import React, { useEffect, useState } from 'react';
import '../dashboardCSS/ViewAllTeachers.css';
import {
  FaUserCircle,
  FaUserPlus,
  FaEdit,
  FaTrashAlt,
  FaUser,
  FaComments,
} from 'react-icons/fa';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  getDoc,
  addDoc,
  doc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { serverTimestamp } from 'firebase/firestore';
import Swal from 'sweetalert2';
import AddNewTeacher from './AddNewTeacher';
import TeacherDetails from './TeacherDetails';

const db = getFirestore();

const ViewAllTeachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeContent, setActiveContent] = useState('AllTeachers');
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null); // ✅ Added

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const createNotification = async (teacherFullName, action) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';

    const usernamesQuery = query(collection(db, 'usernames'), where('email', '==', user.email));
    const usernameSnapshot = await getDocs(usernamesQuery);

    let username = user.email;
    if (!usernameSnapshot.empty) {
      const docSnap = usernameSnapshot.docs[0];
      username = docSnap.id;
    }

    try {
      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `${action} (${teacherFullName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error('Failed to add notification:', error);
    }
  };

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'teachers'));
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setTeachers(list);
      } catch (error) {
        console.error('Error fetching teachers:', error);
        Swal.fire('Error', 'Could not load teachers. Try again later.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, []);

  const handleDeleteTeacher = async (teacher) => {
    const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.trim();

    const confirmResult = await Swal.fire({
      title: 'Are you sure?',
      text: `Delete teacher: ${fullName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'No, Cancel',
    });

    if (!confirmResult.isConfirmed) return;

    const { value: reason } = await Swal.fire({
      title: 'Reason for Deletion',
      input: 'text',
      inputPlaceholder: 'Enter reason for deletion',
      inputValidator: (value) => {
        if (!value) return 'Reason is required!';
      },
      showCancelButton: true,
    });

    if (!reason) return;

    const { value: password } = await Swal.fire({
      title: 'Enter Password to Confirm',
      input: 'password',
      inputPlaceholder: 'Enter your password',
      inputAttributes: { autocapitalize: 'off' },
      showCancelButton: true,
    });

    if (password !== 'chantel@22') {
      Swal.fire('Incorrect Password', 'Teacher was not deleted.', 'error');
      return;
    }

    try {
      Swal.fire('Success!', 'Teacher data is pending deletion approval (Approx. 7 days)', 'success');

      const pendingRef = collection(db, 'teachers', teacher.id, 'deletionRequests');
      await addDoc(pendingRef, {
        reason,
        timestamp: serverTimestamp(),
        status: 'pending',
      });

      const fullNameForNotification = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.trim();
      await createNotification(fullNameForNotification, 'requested deletion of teacher');
    } catch (error) {
      console.error('Error submitting deletion request:', error);
      Swal.fire('Error', 'Could not submit deletion request.', 'error');
    }
  };

  const filteredTeachers = teachers
      .filter(({ personalDetails }) => personalDetails)
      .filter(({ personalDetails, email }) => {
        const search = searchTerm.toLowerCase();
        const fullName = `${personalDetails.firstName || ''} ${personalDetails.lastName || ''}`.toLowerCase();
        const emailLower = (email || '').toLowerCase();
  
        if (activeSearch) {
          return fullName === activeSearch.toLowerCase();
        }
  
        return fullName.includes(search) || emailLower.includes(search);
      });
  
    // ✅ Back button to return from profile view
    const handleBack = () => {
      setSelectedTeacher(null);
    };
  
    if (selectedTeacher) {
      return <TeacherDetails selectedTeacher={selectedTeacher} onBack={handleBack} />;
    }

  return (
    <div className="view-learners-container">
      <h2 className="title">All Teachers</h2>

      <div className="top-controls-container">
        <div className="search-left">
          <div className="search-wrapper">
            <input
              type="text"
              placeholder="Search by name or email"
              className="search-input"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setActiveSearch('');
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            />

            {showSuggestions && searchTerm && (
              <ul className="suggestion-list">
                {filteredTeachers.slice(0, 5).map((teacher, index) => {
                  const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`;
                  const fullId = teacher.personalDetails?.fullId || 'N/A';

                  return (
                    <li
                      key={index}
                      onClick={() => {
                        setSearchTerm(fullName);
                        setActiveSearch(fullName);
                        setShowSuggestions(false);
                      }}
                      className="suggestion-item"
                    >
                      <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                      {fullName} – {fullId}
                    </li>
                  );
                })}
                {filteredTeachers.length === 0 && (
                  <li className="no-match">No matches found</li>
                )}
              </ul>
            )}
          </div>
        </div>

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

        <div className="actions-right">
          <button
            className="add-btn"
            onClick={() => {
              setEditingTeacher(null); // for clean add
              setActiveContent('AddNewTeacher');
            }}
          >
            <FaUserPlus /> Add Teacher
          </button>
        </div>
      </div>

      {activeContent === 'AddNewTeacher' ? (
        <AddNewTeacher
          editData={editingTeacher}
          onBack={() => {
            setEditingTeacher(null);
            setActiveContent('AllTeachers');
          }}
        />
      ) : (
        <>
          {loading ? (
            <p>Loading teachers...</p>
          ) : (
            <div className="teacher-grid">
              {filteredTeachers.length > 0 ? (
                filteredTeachers.map((teacher, index) => (
                  <div className="teacher-card" key={teacher.id || index}>
                    <div
                      className="card-options"
                      onMouseEnter={() => setActiveDropdown(index)}
                      onMouseLeave={() => setActiveDropdown(null)}
                    >
                      <button className="dots-btn">⋮</button>
                      {activeDropdown === index && (
                        <div className="dropdown-menu">
                          <button
                            onClick={() => {
                              setEditingTeacher(teacher);
                              setActiveContent('AddNewTeacher');
                            }}
                          >
                            <FaEdit style={{ marginRight: '8px' }} />Edit
                          </button>
                          <button onClick={() => handleDeleteTeacher(teacher)}>
                            <FaTrashAlt style={{ marginRight: '8px' }} />Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="teacher-image">
                      {teacher.photoURL ? (
                        <img src={teacher.photoURL} alt="Teacher" />
                      ) : (
                        <FaUserCircle size={60} color="#aaa" />
                      )}
                    </div>

                    <h3 className="teacher-name">
                      {teacher.personalDetails?.firstName || ''}{' '}
                      {teacher.personalDetails?.lastName || ''}
                    </h3>
                    <p className="teacher-title">Teacher</p>
                    <p className="teacher-subjects">
                      {teacher.professionalInfo?.classSubjectAssignments?.length > 0 ? (
                        teacher.professionalInfo.classSubjectAssignments.map((assignment, idx) => (
                          <span key={idx}>
                            {assignment.grade}: {assignment.subjects}
                            {idx !== teacher.professionalInfo.classSubjectAssignments.length - 1 && ', '}
                          </span>
                        ))
                      ) : (
                        'Position not available'
                      )}
                    </p>

                    <div className="button-group">
                      <button
                        className="profile-btn"
                        onClick={() => setSelectedTeacher(teacher)}
                      >
                        <FaUser style={{ fontSize: '12px', marginRight: 6 }} />
                        Profile
                      </button>
                      <button className="chat-btn">
                        <FaComments style={{ fontSize: '12px', marginRight: 6 }} />
                        Chat
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p>No teachers found.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ViewAllTeachers;
