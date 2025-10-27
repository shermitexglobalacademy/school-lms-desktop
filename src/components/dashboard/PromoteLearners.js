import React, { useEffect, useState } from 'react';
import '../dashboardCSS/PromoteLearners.css';
import { FaUserCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { getAuth } from 'firebase/auth';
import { serverTimestamp } from 'firebase/firestore';
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  query,
  where,
  updateDoc,
  doc,
  addDoc,
} from 'firebase/firestore';

const db = getFirestore();

const gradeOptions = [
  'Grade R', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4',
  'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9',
  'Grade 10', 'Grade 11', 'Grade 12'
];

const PromoteLearners = () => {
  const [learners, setLearners] = useState([]);
  const [promotionHistory, setPromotionHistory] = useState([]);
  const [viewHistory, setViewHistory] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const learnersPerPage = 10;
  const [actionFilter, setActionFilter] = useState('');

  const fetchLearners = async () => {
    const snapshot = await getDocs(collection(db, 'students'));
    const learnersList = snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
    setLearners(learnersList);
  };

  const fetchPromotionHistory = async () => {
    const allHistory = [];
    const studentsSnapshot = await getDocs(collection(db, 'students'));

    for (const studentDoc of studentsSnapshot.docs) {
      const historySnapshot = await getDocs(collection(db, 'students', studentDoc.id, 'promotionHistory'));
      historySnapshot.forEach(hist => {
        allHistory.push({
          id: hist.id,
          studentId: studentDoc.id,
          ...hist.data(),
        });
      });
    }

    setPromotionHistory(allHistory);
  };

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const createNotification = async (studentName, action) => {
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
        action: `${action} (${studentName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error("Failed to add notification:", error);
    }
  };

  useEffect(() => {
    if (viewHistory) {
      fetchPromotionHistory();
    } else {
      fetchLearners();
    }
  }, [viewHistory]);

  const filteredLearners = learners.filter(({ learnerDetails }) => {
    const fullName = `${learnerDetails.name || ''} ${learnerDetails.surname || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) ||
      learnerDetails.registrationNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = gradeFilter ? learnerDetails.grade === gradeFilter : true;
    return matchesSearch && matchesGrade;
  });

  const filteredHistory = promotionHistory.filter((item) => {
    const fullName = `${item.name || ''} ${item.surname || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const totalPages = Math.ceil(
    (viewHistory ? filteredHistory.length : filteredLearners.length) / learnersPerPage
  );

  const currentList = viewHistory
    ? filteredHistory.slice((currentPage - 1) * learnersPerPage, currentPage * learnersPerPage)
    : filteredLearners.slice((currentPage - 1) * learnersPerPage, currentPage * learnersPerPage);

  const promoteStudent = async (learner) => {
    const { learnerDetails } = learner;
    const currentGradeIndex = gradeOptions.indexOf(learnerDetails.grade);

    if (currentGradeIndex === -1 || currentGradeIndex === gradeOptions.length - 1) {
      return Swal.fire('Notice', `${learnerDetails.name} is already in the final grade.`, 'info');
    }

    const nextGrade = gradeOptions[currentGradeIndex + 1];
    const currentYear = new Date().getFullYear();

    const updatedDetails = {
      ...learnerDetails,
      grade: nextGrade,
      year: currentYear,
    };

    try {
      // ✅ Update the student's grade
      await updateDoc(doc(db, 'students', learner.id), {
        learnerDetails: updatedDetails
      });

      // ✅ Add promotion history record
      await addDoc(collection(db, 'students', learner.id, 'promotionHistory'), {
        name: learnerDetails.name,
        surname: learnerDetails.surname,
        registrationNumber: learnerDetails.registrationNumber,
        previousGrade: learnerDetails.grade,
        promotedTo: nextGrade,
        promotedYear: currentYear,
        timestamp: new Date(),
        action: 'promoted'
      });

      // ✅ Notify success and refresh
      Swal.fire('Promoted!', `${learnerDetails.name} has been promoted to ${nextGrade}.`, 'success');
      fetchLearners(); // refresh list

      // ✅ Create notification
      const fullName = `${learnerDetails.name} ${learnerDetails.surname}`;
      await createNotification(`${fullName} (${currentYear})`, "promoted a student");

    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Failed to promote learner. Please try again.', 'error');
    }
  };

  const demoteStudent = async (learner) => {
    const { learnerDetails } = learner;
    const currentGradeIndex = gradeOptions.indexOf(learnerDetails.grade);

    if (currentGradeIndex === -1) {
      return Swal.fire('Error', 'Invalid current grade. Please check the student record.', 'error');
    }

    if (currentGradeIndex === 0) {
      return Swal.fire('Notice', `${learnerDetails.name} is already in the lowest grade.`, 'info');
    }

    const previousGrade = gradeOptions[currentGradeIndex - 1];
    const updatedDetails = {
      ...learnerDetails,
      grade: previousGrade,
      year: new Date().getFullYear()
    };

    try {
      await updateDoc(doc(db, 'students', learner.id), {
        learnerDetails: updatedDetails
      });

      await addDoc(collection(db, 'students', learner.id, 'promotionHistory'), {
        name: learnerDetails.name,
        surname: learnerDetails.surname,
        registrationNumber: learnerDetails.registrationNumber,
        previousGrade: learnerDetails.grade,
        promotedTo: previousGrade,
        promotedYear: new Date().getFullYear(),
        timestamp: new Date(),
        action: 'demoted'
      });

      Swal.fire('Demoted!', `${learnerDetails.name} has been demoted to ${previousGrade}.`, 'success');
      fetchLearners();

      // ✅ Send notification with full name and year
      const fullName = `${learnerDetails.name} ${learnerDetails.surname}`;
      const year = new Date().getFullYear();
      await createNotification(`${fullName} (${year})`, "demoted a student");

    } catch (error) {
      console.error('Demotion error:', error);
      Swal.fire('Error', 'Failed to demote learner. Please try again.', 'error');
    }
  };

  const promoteAllLearners = async () => {
    if (!gradeFilter) {
      return Swal.fire('Select Grade', 'Please select a grade to promote all learners.', 'warning');
    }

    const learnersToPromote = filteredLearners.filter(({ learnerDetails }) => {
      const idx = gradeOptions.indexOf(learnerDetails.grade);
      return idx >= 0 && idx < gradeOptions.length - 1; // not already in final grade
    });

    if (learnersToPromote.length === 0) {
      return Swal.fire('No Eligible Learners', 'All learners in this grade are already in the final grade.', 'info');
    }

    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: `You are about to promote all ${learnersToPromote.length} learners in ${gradeFilter} to the next grade.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Promote All',
      cancelButtonText: 'Cancel'
    });

    if (!confirm.isConfirmed) return;

    try {
      const currentYear = new Date().getFullYear();

      for (const learner of learnersToPromote) {
        const currentIndex = gradeOptions.indexOf(learner.learnerDetails.grade);
        const nextGrade = gradeOptions[currentIndex + 1];
        const updatedDetails = {
          ...learner.learnerDetails,
          grade: nextGrade,
          year: currentYear
        };

        await updateDoc(doc(db, 'students', learner.id), {
          learnerDetails: updatedDetails
        });

        // ✅ Add to promotion history
        await addDoc(collection(db, 'students', learner.id, 'promotionHistory'), {
          name: learner.learnerDetails.name,
          surname: learner.learnerDetails.surname,
          registrationNumber: learner.learnerDetails.registrationNumber,
          previousGrade: learner.learnerDetails.grade,
          promotedTo: nextGrade,
          promotedYear: currentYear,
          action: 'promoted'
        });
      }

      Swal.fire('Success', `All learners in ${gradeFilter} promoted to the next grade.`, 'success');
      fetchLearners(); // refresh table

      // ✅ Send general batch promotion notification with grade and year
      await createNotification(
        `all ${gradeFilter} students (${currentYear})`,
        `promoted all ${gradeFilter} students (${currentYear})`
      );

    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Failed to promote all learners. Please try again.', 'error');
    }
  };

  const handlePageChange = (direction) => {
    if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    } else if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  return (
    <div className="view-learners-container">
      <h2>{viewHistory ? 'Promotion History' : 'Promote Learners'}</h2>

      {/* Search Input & Suggestions */}
      {!viewHistory && (
        <>
          <div className="promote-search-container">
            <input
              type="text"
              placeholder="Search by name or reg number..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setActiveSearch('');
                setCurrentPage(1);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            />

            {showSuggestions && searchTerm && (
              <ul className="promote-suggestion-list">
                {filteredLearners.slice(0, 5).map(({ learnerDetails }, index) => {
                  const fullName = `${learnerDetails.name || ''} ${learnerDetails.surname || ''}`;
                  return (
                    <li
                      key={index}
                      onClick={() => {
                        setSearchTerm(fullName);
                        setActiveSearch(fullName);
                        setShowSuggestions(false);
                        setCurrentPage(1);
                      }}
                      className="suggestion-item"
                    >
                      <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                      {fullName} – {learnerDetails.registrationNumber}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}

      {/* Filters and View History Button */}
      {!viewHistory && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <div className="filter-panel">
            <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
              <option value="">All Grades</option>
              {gradeOptions.map((grade) => (
                <option key={grade} value={grade}>{grade}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setViewHistory(true);
              setCurrentPage(1);
            }}
            className="clear-filter-btn"
          >
            View Promotion History
          </button>
        </div>
      )}

      {viewHistory && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
          <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="">All Actions</option>
            <option value="promoted">Promoted</option>
            <option value="demoted">Demoted</option>
          </select>

          <button
            onClick={() => {
              setViewHistory(false);
              setCurrentPage(1);
            }}
            className="clear-filter-btn"
          >
            View Current Learners
          </button>
        </div>
      )}

      {/* Promote All Button */}
      {!viewHistory && gradeFilter && filteredLearners && filteredLearners.length > 0 && (
        <button
          className="edit-button"
          style={{ marginBottom: '10px' }}
          onClick={promoteAllLearners}
        >
          Promote All to Next Grade
        </button>
      )}

      {/* Table Display */}
      {viewHistory ? (
        <table className="learners-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Full Names</th>
              <th>Reg Number</th>
              <th>From Grade</th>
              <th>To Grade</th>
              <th>Year</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {currentList
              .filter((entry) => !actionFilter || entry.action === actionFilter)
              .map((entry, idx) => (
                <tr key={entry.id}>
                  <td>{idx + 1}</td>
                  <td>{entry.name} {entry.surname}</td>
                  <td>{entry.registrationNumber}</td>
                  <td>{entry.previousGrade}</td>
                  <td>{entry.promotedTo}</td>
                  <td>{entry.promotedYear}</td>
                  <td>
                    <span className={`action-tag ${entry.action === 'promoted' ? 'promoted' : 'demoted'}`}>
                      {entry.action === 'promoted' ? '↑ Promoted' : '↓ Demoted'}
                    </span>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <table className="learners-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Full Names</th>
              <th>Reg Number</th>
              <th>Grade</th>
              <th>Year</th>
              <th>Next Grade</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {currentList.map((learner, idx) => {
              const { learnerDetails } = learner;
              const fullName = `${learnerDetails.name} ${learnerDetails.surname}`;
              const currentGradeIndex = gradeOptions.indexOf(learnerDetails.grade);
              const nextGrade = gradeOptions[currentGradeIndex + 1] || 'Final Grade';

              return (
                <tr key={learner.id}>
                  <td>{idx + 1}</td>
                  <td>{fullName}</td>
                  <td>{learnerDetails.registrationNumber}</td>
                  <td>{learnerDetails.grade}</td>
                  <td>{learnerDetails.year}</td>
                  <td>{nextGrade}</td>
                  <td>
                    {nextGrade === 'Final Grade' ? (
                      <span>Graduated</span>
                    ) : (
                      <div className="action-dropdown">
                        <button className="dropdown-button">Actions ▼</button>
                        <div className="dropdown-menu">
                          <div onClick={() => promoteStudent(learner)}>Promote to {nextGrade}</div>
                          <div
                            onClick={() => demoteStudent(learner)}
                            style={{
                              color: learnerDetails.grade === 'Grade R' ? '#aaa' : '#333',
                              pointerEvents: learnerDetails.grade === 'Grade R' ? 'none' : 'auto'
                            }}
                          >
                            Demote to Previous Grade
                          </div>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      <div className="pagination-controls">
        <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>
          Prev
        </button>
        <span>Page {currentPage} of {totalPages}</span>
        <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>
          Next
        </button>
      </div>
    </div>
  );
};

export default PromoteLearners;
