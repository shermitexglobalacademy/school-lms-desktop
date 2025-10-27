import React, { useEffect, useState } from 'react';
import '../dashboardCSS/LearnersParents.css';
import { FaUserCircle } from 'react-icons/fa';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  addDoc,
  doc, 
  getDoc, 
  serverTimestamp
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const LearnersParents = () => {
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
  const [selectedLearner, setSelectedLearner] = useState(null);

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  const createNotification = async (learnerName) => {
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
        action: `exported parent details for ${learnerName}`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (e) {
      console.warn('Notification error:', e);
    }
  };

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
      title: 'Export Parent Details?',
      text: 'This will generate a PDF of the selected learner’s parent info.',
      showCancelButton: true,
      confirmButtonText: 'Export',
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);
    const learnerName = `${selectedLearner.learnerDetails?.name || ''} ${selectedLearner.learnerDetails?.surname || ''}`;
    doc.text(`Parent Details for ${learnerName}`, 14, 15);

    const buildTable = (parent, label, startY) => {
      const details = parent || {};
      const rows = Object.entries({
        'Title': details.title,
        'Surname': details.surname,
        'Names': details.names,
        'Relationship': details.relationship,
        'ID Type': details.idType,
        'Full ID': details.fullId,
        'Home Address': details.homeAddress,
        'Work Address': details.workAddress,
        'Marital Status': details.maritalStatus,
        'Occupation': details.occupation,
        'Home/Work Number': details.homeWorkNumber,
        'Mobile Number': details.mobileNumber,
        'Email': details.email,
        'Preferred Contact Method': details.preferredContact,
      }).map(([key, val]) => [key, val || 'N/A']);

      doc.setFontSize(12);
      doc.text(label, 14, startY);

      doc.autoTable({
        startY: startY + 4,
        head: [['Field', 'Value']],
        body: rows,
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
        theme: 'grid',
      });

      return doc.autoTable.previous.finalY + 10;
    };

    let y = 25;
    y = buildTable(selectedLearner.parent1, 'Parent 1', y);
    doc.addPage();
    buildTable(selectedLearner.parent2, 'Parent 2', 20);

    doc.save(`ParentDetails-${learnerName}.pdf`);
    await createNotification(learnerName);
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
            parent1: data.parent1,
            parent2: data.parent2,
          });
        }

        setLearners(learnersList);
      } catch (error) {
        console.error('Error fetching learners:', error);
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

      if (activeSearch) return fullName === activeSearch.toLowerCase();

      const matchesSearch = fullName.includes(search) || regNum.includes(search);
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
    if (direction === 'prev' && currentPage > 1) setCurrentPage(currentPage - 1);
    if (direction === 'next' && currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  const gradeOptions = ['Grade R', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
  const uniqueYears = [...new Set(learners.map((l) => l.registrationYear).filter(Boolean))];

  const handleBack = () => {
    setSelectedLearner(null);
  };

  const renderParentCard = (parent, label) => {
    const fieldLabels = {
      title: 'Title',
      surname: 'Parent Surname',
      names: 'Parent Names',
      relationship: 'Relationship to Learner',
      idType: 'ID Type',
      fullId: 'Full ID',
      homeAddress: 'Home Address',
      workAddress: 'Work Address',
      maritalStatus: 'Marital Status',
      occupation: 'Occupation',
      homeWorkNumber: 'Home/Work Number',
      mobileNumber: 'Mobile Number',
      email: 'Email',
      preferredContact: 'Preferred Contact Method',
    };

    return (
      <div className="parent-card">
        <h3 className="card-heading">{label}</h3>
        <div className="parent-photo-placeholder">Photo</div>
        <div className="parent-details-table">
          <table>
            <tbody>
              {Object.entries(fieldLabels).map(([key, label]) => (
                <tr key={key}>
                  <td className="field-label">{label}</td>
                  <td className="field-value">{parent?.[key] || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="learners-parents-container">
      {!selectedLearner ? (
        <>
          <h2>Learners and Parents</h2>
          <div className="parents-search-container">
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
              <ul className="parents-suggestion-list">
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
                    <th className="wide-column">Learner's Names</th>
                    <th>Reg. Number</th>
                    <th>Grade</th>
                    <th>Parent Names</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {currentLearners.map((learner) => {
                    const details = learner.learnerDetails;
                    return (
                      <tr key={learner.id}>
                        <td className="wide-column">{`${details.name || ''} ${details.surname || ''}`}</td>
                        <td>{details.registrationNumber || 'N/A'}</td>
                        <td>{details.grade || 'N/A'}</td>
                        <td>{details.parentName || 'N/A'}</td>
                        <td>
                          <button
                            className="edit-button"
                            onClick={() => setSelectedLearner(learner)}
                          >
                            View Parent
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="pagination-controls">
                <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>Prev</button>
                <span>Page {currentPage} of {totalPages}</span>
                <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>Next</button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <button onClick={handleBack} className="back-btn" style={{ marginBottom: '15px' }}>
            ← Back to List
          </button>
          <h2 style={{ marginBottom: '20px' }}>
            Parent Details for {selectedLearner.learnerDetails?.name} {selectedLearner.learnerDetails?.surname}
          </h2>
          {renderParentCard(selectedLearner.parent1, 'Parent 1')}
          {renderParentCard(selectedLearner.parent2, 'Parent 2')}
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
        </>
      )}
    </div>
  );
};

export default LearnersParents;
