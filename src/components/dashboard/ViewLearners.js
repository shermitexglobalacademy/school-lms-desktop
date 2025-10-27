import React, { useEffect, useState } from 'react';
import '../dashboardCSS/ViewLearners.css';
import { FaUserCircle } from 'react-icons/fa';
import { doc, deleteDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { serverTimestamp } from 'firebase/firestore';
import Swal from 'sweetalert2';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  addDoc,
  getDoc,
  where,
} from 'firebase/firestore';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const db = getFirestore();

const ViewLearners = () => {
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const learnersPerPage = 10;
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const createNotification = async (learnerFullName, action) => {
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
        action: `${action} (${learnerFullName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error("Failed to add notification:", error);
    }
  };

  const fetchAndExportLearner = async (learnerId) => {
    try {
      const docRef = doc(db, 'students', learnerId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const fullData = docSnap.data();
        fullData.id = learnerId; // preserve the ID in case you need it
        exportLearnerToPDF(fullData);
      } else {
        Swal.fire('Error', 'Learner record not found.', 'error');
      }
    } catch (error) {
      console.error("Failed to fetch learner details:", error);
      Swal.fire('Error', 'Failed to load full learner details.', 'error');
    }
  };
  const exportLearnerToPDF = async (formData) => {
    const fullName = `${formData.learnerDetails?.name || ''} ${formData.learnerDetails?.surname || ''}`.trim();

    // 🔐 Password prompt
    const { value: pwd } = await Swal.fire({
      title: 'Enter admin password to export',
      input: 'password',
      inputPlaceholder: 'Password',
      showCancelButton: true,
      inputAttributes: { autocapitalize: 'off' },
    });

    if (pwd !== 'chantel@22') return Swal.fire('Wrong password', '', 'error');

    // ✅ Confirmation prompt
    const confirm = await Swal.fire({
      icon: 'question',
      title: 'Export Learner Profile?',
      text: `This will generate a PDF for ${fullName}.`,
      showCancelButton: true,
      confirmButtonText: 'Export',
    });

    if (!confirm.isConfirmed) return;

    // 📝 Start PDF
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`Learner Profile: ${fullName}`, 14, 15);

    // 🧠 Field ordering helpers
    const buildMap = (dataObj = {}, order = []) => {
      return order.map(key => [
        key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
        dataObj[key] || 'N/A'
      ]);
    };

    const sections = [
      {
        title: 'Learner Details',
        data: buildMap(formData.learnerDetails, [
          'surname', 'name', 'idType', 'fullId', 'parentName', 'studentEmail',
          'dateOfBirth', 'gender', 'grade', 'year', 'nationality',
          'religion', 'race', 'homeLanguage', 'secondLanguage'
        ])
      },
      {
        title: 'School Information',
        data: buildMap(formData.schoolDetails, [
          'schoolName', 'schoolGrade', 'schoolAddress', 'schoolContact', 'challenges'
        ])
      },
      {
        title: 'Medical Information',
        data: buildMap(formData.medicalInfo, [
          'doctorName', 'doctorContact', 'chronicIllness', 'hasAllergies',
          'allergyDetails', 'medicalAidName', 'medicalAidNumber', 'mainMemberName'
        ])
      },
      {
        title: 'Parent 1 Details',
        data: buildMap(formData.parent1, [
          'title', 'surname', 'names', 'relationship', 'idType', 'fullId',
          'homeAddress', 'workAddress', 'maritalStatus', 'occupation',
          'homeWorkNumber', 'mobileNumber', 'email', 'preferredContact'
        ])
      },
      {
        title: 'Parent 2 Details',
        data: buildMap(formData.parent2, [
          'title', 'surname', 'names', 'relationship', 'idType', 'fullId',
          'homeAddress', 'workAddress', 'maritalStatus', 'occupation',
          'homeWorkNumber', 'mobileNumber', 'email', 'preferredContact'
        ])
      },
      {
        title: 'Emergency Contact',
        data: buildMap(formData.emergencyContact, [
          'surname', 'names', 'relationship', 'mobileNumber', 'workNumber'
        ])
      },
      {
        title: 'Account Responsible',
        data: buildMap(formData.accountResponsible, [
          'title', 'surname', 'names', 'relationship', 'idType', 'fullId',
          'homeAddress', 'workAddress', 'maritalStatus', 'occupation',
          'homeWorkNumber', 'mobileNumber', 'email', 'preferredContact'
        ])
      }
    ];

    // 📄 Render PDF sections with auto-page break
    let y = 25;
    sections.forEach((section, index) => {
      if (index !== 0 && y > 240) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(12);
      doc.text(section.title, 14, y);
      y += 5;

      doc.autoTable({
        startY: y,
        head: [['Field', 'Value']],
        body: section.data,
        styles: { fontSize: 8 },
        margin: { top: 10, left: 14, right: 14 },
        theme: 'grid',
        didDrawPage: (data) => {
          y = data.cursor.y + 10;
        },
      });
    });

    doc.save(`${fullName}_profile.pdf`);

    // 📢 Notification
    await createNotification(fullName, 'exported learner profile PDF');
  };

  useEffect(() => {
    const fetchLearners = async () => {
      try {
        const learnersSnapshot = await getDocs(collection(db, 'students'));
        const learnersList = [];

        for (const doc of learnersSnapshot.docs) {
          const data = doc.data();
          const details = data.learnerDetails;
          let registrationDate = 'N/A';
          let regYear = '';

          try {
            const paymentsRef = collection(db, 'students', doc.id, 'payments');
            const q = query(paymentsRef, where('reason', '==', 'Registration Fee'));
            const paymentsSnap = await getDocs(q);

            if (!paymentsSnap.empty) {
              const regPayment = paymentsSnap.docs[0].data();
              const timestamp = regPayment.submittedAt;

              if (timestamp?.toDate) {
                const dateObj = timestamp.toDate();
                registrationDate = dateObj.toISOString().split('T')[0];
                regYear = dateObj.getFullYear().toString();
              }
            }
          } catch (innerError) {
            console.error(`Error fetching payments for ${doc.id}:`, innerError);
          }

          learnersList.push({
            id: doc.id,
            learnerDetails: details,
            registrationDate,
            registrationYear: regYear,
          });
        }

        setLearners(learnersList);
      } catch (error) {
        console.error("Error fetching learners:", error);
        Swal.fire('Error', 'Could not load learners. Try again later.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchLearners();
  }, []);

  const filteredLearners = learners
    .filter(({ learnerDetails }) => learnerDetails)
    .filter(({ learnerDetails, registrationYear }) => {
      const search = searchTerm.toLowerCase();
      const fullName = `${learnerDetails.name || ''} ${learnerDetails.surname || ''}`.toLowerCase();
      const regNum = learnerDetails.registrationNumber?.toLowerCase() || '';
      const gender = (learnerDetails.gender || '').toLowerCase();
      const grade = (learnerDetails.grade || '').toLowerCase();

      if (activeSearch) {
        return fullName === activeSearch.toLowerCase();
      }

      const matchesSearch =
        fullName.includes(search) || regNum.includes(search);

      const matchesGrade = gradeFilter ? grade === gradeFilter.toLowerCase() : true;
      const matchesYear = yearFilter ? registrationYear === yearFilter : true;
      const matchesGender = genderFilter ? gender === genderFilter.toLowerCase() : true;

      return matchesSearch && matchesGrade && matchesYear && matchesGender;
    });

  const indexOfLast = currentPage * learnersPerPage;
  const indexOfFirst = indexOfLast - learnersPerPage;
  const currentLearners = filteredLearners.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(1, Math.ceil(filteredLearners.length / learnersPerPage));

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
    if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const gradeOptions = ['Grade R', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
  const uniqueYears = [...new Set(learners.map((l) => l.registrationYear).filter(Boolean))];

  const handleDeleteLearner = async (learner) => {
    const fullName = `${learner.learnerDetails.name} ${learner.learnerDetails.surname}`;
  
    const confirmResult = await Swal.fire({
      title: 'Are you sure?',
      text: `Delete learner: ${fullName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'No, Cancel',
    });
    if (!confirmResult.isConfirmed) return;
  
    const { value: reason } = await Swal.fire({
      title: 'Reason for Deletion',
      input: 'text',
      inputPlaceholder: 'Enter a reason',
      inputValidator: (value) => (!value ? 'Reason is required!' : undefined),
      showCancelButton: true,
    });
    if (!reason) return;
  
    const { value: password } = await Swal.fire({
      title: 'Enter Password to Confirm',
      input: 'password',
      inputPlaceholder: 'Enter password',
      inputAttributes: { autocapitalize: 'off' },
      showCancelButton: true,
    });
    if (password !== 'chantel@22') {
      Swal.fire('Incorrect Password', 'Learner was not deleted.', 'error');
      return;
    }
  
    const auth = getAuth();
    const user = auth.currentUser;
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';
  
    const learnerRef = doc(db, 'students', learner.id);
    const learnerSnap = await getDoc(learnerRef);
    if (!learnerSnap.exists()) return;
  
    const learnerData = learnerSnap.data();
  
    // 🔁 Save full deletion entry immediately (viewable in history even if pending)
    await addDoc(collection(db, 'studentDeletionHistory'), {
      name: fullName,
      regNumber: learnerData.learnerDetails?.fullId || '',
      deletedLearnerData: learnerData,
      reason,
      approvedAt: null,
      approvedBy: null,
      status: 'pending',
      requestedAt: serverTimestamp(),
    });
  
    // 🔁 Create pending deletion request
    await addDoc(collection(db, 'students', learner.id, 'deletionRequests'), {
      reason,
      timestamp: serverTimestamp(),
      status: 'pending',
    });
  
    await createNotification(fullName, 'requested deletion of learner');
    Swal.fire('Success!', 'Learner data is pending deletion approval (Approx. 7 days)', 'success');
  };  

  return (
    <div className="view-learners-container">
      <h2>All Registered Learners</h2>

      <div className="search-container">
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
          <ul className="suggestion-list">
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
            {filteredLearners.length === 0 && (
              <li className="no-match">No matches found</li>
            )}
          </ul>
        )}
      </div>

      <div className="filter-panel">
        <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
          <option value="">All Grades</option>
          {gradeOptions.map((grade) => (
            <option key={grade} value={grade}>{grade}</option>
          ))}
        </select>

        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="">All Years</option>
          {uniqueYears.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>

        <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
          <option value="">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
        </select>
      </div>

      {loading ? (
        <p>Loading learners...</p>
      ) : (
        <>
          <table className="learners-table">
            <thead>
              <tr>
                <th className="narrow-column">#</th>
                <th className="wide-column">Full Names</th>
                <th>Reg Number</th>
                <th>ID Number</th>
                <th>Grade</th>
                <th>Registered</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {currentLearners.map((learner, index) => {
                const details = learner.learnerDetails;
                if (!details) return null;

                return (
                  <tr key={learner.id}>
                    <td className="narrow-column">{index + 1}</td>
                    <td className="wide-column">{`${details.name || ''} ${details.surname || ''}`}</td>
                    <td>{details.registrationNumber || 'N/A'}</td>
                    <td>{details.fullId || 'N/A'}</td>
                    <td>{details.grade || 'N/A'}</td>
                    <td>{learner.registrationDate}</td>
                    <td>
                      <div className="action-dropdown">
                        <button className="dropdown-button">Actions ▼</button>
                        <div className="dropdown-menu">
                          <div onClick={() => window.print()}>Print Learner Details</div>
                          <div onClick={() => fetchAndExportLearner(learner.id)}>Export Learner Details</div>
                          <div onClick={() => handleDeleteLearner(learner)}>Delete Learner Details</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="pagination-controls">
            <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>
              Prev
            </button>
            <span>Page {currentPage} of {totalPages}</span>
            <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ViewLearners;
