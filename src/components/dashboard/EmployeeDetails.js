import React, { useEffect, useState } from 'react';
import '../dashboardCSS/LearnersParents.css';
import { FaUserCircle } from 'react-icons/fa';
import { 
  getFirestore, 
  collection, 
  getDocs,
  doc,
  getDoc,
  query,
  where,
  addDoc,
  serverTimestamp,
 } from 'firebase/firestore';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const EmployeeDetails = ({ selectedEmployee: propEmployee, onBack }) => {
  const [employees, setEmployees] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(propEmployee || null);

  // Fetch employees if component is used standalone (not passed selectedEmployee)
  useEffect(() => {
    if (propEmployee) return;
    const fetchEmployees = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'employees'));
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setEmployees(list);
      } catch (error) {
        console.error('Error fetching employees:', error);
        Swal.fire('Error', 'Could not load employees.', 'error');
      }
    };

    fetchEmployees();
  }, [propEmployee]);

  const handleBack = () => {
    if (onBack) onBack();
    else setSelectedEmployee(null);
  };

  const filteredEmployees = employees.filter((employee) => {
    const fullName = `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase());
  });

  const renderCard = (title, data) => (
    <div className="parent-card">
      <h3 className="card-heading">{title}</h3>
      {title === 'Personal Details' && <div className="parent-photo-placeholder">Photo</div>}
      <div className="parent-details-table">
        <table>
          <tbody>
            {Object.entries(data).map(([label, value]) => (
              <tr key={label}>
                <td className="field-label">{label}</td>
                <td className="field-value">{value || 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderEmployeeCard = (employee) => {
    const personal = employee.personalDetails || {};
    const education = employee.educationDetails || {};
    const professional = employee.professionalInfo || {};
    const employment = employee.employmentSpecifics || {};
    const other = employee.otherDetails || {};
    const docs = employee.supportingDocuments || {};

    const personalMap = {
      'Full Name': `${personal.firstName || ''} ${personal.lastName || ''}`,
      'ID Type': personal.idType,
      'Full ID': personal.fullId,
      'Gender': personal.gender,
      'Date of Birth': personal.dob,
      'Race': personal.race,
      'Nationality': personal.nationality,
      'Place of Birth': personal.pob,
      'Email': personal.email,
      'Phone': personal.phone,
      'Alternate Phone': personal.altPhone,
      'Marital Status': personal.maritalStatus,
      'Number of Dependents': personal.dependents,
      'Address': personal.address,
      'Postal Address': personal.postalAddress,
    };

    const educationMap = {
      'Highest Qualification': education.highestQualification,
      'Relevant Certifications': education.certifications,
      'Institution Name': education.institutionName,
      'Date of Completion': education.completionDate,
    };

    const professionalMap = {
      'Employment History': professional.employmentHistory,
      'Key Responsibilities & Achievements': professional.responsibilitiesAchievements,
      'Employment Gaps (if any)': professional.employmentGaps,
    };

    const employmentMap = {
      'Position Applied For': employment.positionApplied,
      'Desired Salary': employment.desiredSalary,
      'Availability to Start': employment.availability,
    };

    const otherMap = {
      'Bank Details': other.bankDetails,
      'Tax Number': other.taxNumber,
      'Emergency Contact': other.emergencyContact,
      'Medical Info': other.medicalInfo,
      'Criminal Record': other.criminalRecord,
      'References': other.references,
    };

    const documentMap = {
      'SA ID': docs.saId,
      'Qualification Certificates': docs.qualificationCertificates,
      'PSIRA Certificate': docs.psiraCertificate,
      'Police Clearance Certificate': docs.policeClearance,
      'Recent Police Clearance': docs.recentPoliceClearance,
      'Work Permit': docs.workPermit,
      'Proof of Address': docs.proofOfAddress,
    };

    return (
      <>
        {renderCard('Personal Details', personalMap)}
        {renderCard('Education & Qualifications', educationMap)}
        {renderCard('Work Experience', professionalMap)}
        {renderCard('Employment Specifics', employmentMap)}
        {renderCard('Other Details', otherMap)}
        {renderCard('Supporting Documents (Attachments)', documentMap)}
      </>
    );
  };

  const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '';

  const createNotification = async (employeeName) => {
    const user = auth.currentUser;
    if (!user) return;

    let username = 'Unknown';
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const role = userDoc.exists() ? userDoc.data()?.role : 'user';
      const q = query(collection(db, 'usernames'), where('email', '==', user.email));
      const snap = await getDocs(q);
      if (!snap.empty) {
        username = snap.docs[0].id;
      } else {
        username = user.displayName || user.email;
      }

      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `exported details for employee ${employeeName}`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (e) {
      console.warn('Notification error:', e);
    }
  };

  const exportToPDF = async (employee) => {
    if (!employee) return;

    // 🔐 Password confirmation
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
      title: 'Export Employee Profile?',
      text: 'This will generate a PDF of this employee\'s profile details.',
      showCancelButton: true,
      confirmButtonText: 'Export',
    });

    if (!confirm.isConfirmed) return;

    const doc = new jsPDF();
    doc.setFontSize(14);

    const personal = employee.personalDetails || {};
    const education = employee.educationDetails || {};
    const professional = employee.professionalInfo || {};
    const employment = employee.employmentSpecifics || {};
    const other = employee.otherDetails || {};
    const docs = employee.supportingDocuments || {};

    const personalMap = {
      'Full Name': `${personal.firstName || ''} ${personal.lastName || ''}`,
      'ID Type': personal.idType,
      'Full ID': personal.fullId,
      'Gender': personal.gender,
      'Date of Birth': personal.dob,
      'Race': personal.race,
      'Nationality': personal.nationality,
      'Place of Birth': personal.pob,
      'Email': personal.email,
      'Phone': personal.phone,
      'Alternate Phone': personal.altPhone,
      'Marital Status': personal.maritalStatus,
      'Number of Dependents': personal.dependents,
      'Address': personal.address,
      'Postal Address': personal.postalAddress,
    };

    const educationMap = {
      'Highest Qualification': education.highestQualification,
      'Relevant Certifications': education.certifications,
      'Institution Name': education.institutionName,
      'Date of Completion': education.completionDate,
    };

    const professionalMap = {
      'Employment History': professional.employmentHistory,
      'Key Responsibilities & Achievements': professional.responsibilitiesAchievements,
      'Employment Gaps (if any)': professional.employmentGaps,
    };

    const employmentMap = {
      'Position Applied For': employment.positionApplied,
      'Desired Salary': employment.desiredSalary,
      'Availability to Start': employment.availability,
    };

    const otherMap = {
      'Bank Details': other.bankDetails,
      'Tax Number': other.taxNumber,
      'Emergency Contact': other.emergencyContact,
      'Medical Info': other.medicalInfo,
      'Criminal Record': other.criminalRecord,
      'References': other.references,
    };

    const documentMap = {
      'SA ID': docs.saId,
      'Qualification Certificates': docs.qualificationCertificates,
      'PSIRA Certificate': docs.psiraCertificate,
      'Police Clearance Certificate': docs.policeClearance,
      'Recent Police Clearance': docs.recentPoliceClearance,
      'Work Permit': docs.workPermit,
      'Proof of Address': docs.proofOfAddress,
    };

    const sections = [
      { title: 'Personal Details', data: personalMap },
      { title: 'Education & Qualifications', data: educationMap },
      { title: 'Work Experience', data: professionalMap, newPage: true },
      { title: 'Employment Specifics', data: employmentMap },
      { title: 'Other Details', data: otherMap },
      { title: 'Supporting Documents', data: documentMap, newPage: true },
    ];

    let y = 20;
    doc.text(`Employee Profile: ${personal.firstName || ''} ${personal.lastName || ''}`, 14, y);
    y += 10;

    sections.forEach((section) => {
      if (section.newPage) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(12);
      doc.text(section.title, 14, y);
      y += 5;

      const rows = Object.entries(section.data).map(([label, value]) => [
        label,
        typeof value === 'string' ? value : JSON.stringify(value || 'N/A'),
      ]);

      doc.autoTable({
        startY: y,
        head: [['Field', 'Value']],
        body: rows,
        styles: { fontSize: 8 },
        margin: { top: 10, left: 14, right: 14 },
        theme: 'grid',
        didDrawPage: (data) => {
          y = data.cursor.y + 10;
        },
      });
    });

    const fullName = `${personal.firstName || ''} ${personal.lastName || ''}`.trim();
    doc.save(`${fullName || 'employee'}_profile.pdf`);

    await createNotification(fullName);
  };

  return (
    <div className="learners-parents-container">
      {!selectedEmployee ? (
        <>
          <h2>All Employees</h2>
          <div className="teacher-details-search-container">
            <input
              type="text"
              placeholder="Search by name..."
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
                {filteredEmployees.slice(0, 5).map((employee, index) => {
                  const fullName = `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`;
                  return (
                    <li
                      key={index}
                      onClick={() => {
                        setSearchTerm(fullName);
                        setActiveSearch(fullName);
                        setShowSuggestions(false);
                        setSelectedEmployee(employee);
                      }}
                      className="suggestion-item"
                    >
                      <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                      {fullName} – {employee.personalDetails?.fullId}
                    </li>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <li className="no-match">No matches found</li>
                )}
              </ul>
            )}
          </div>

          <table className="learners-table">
            <thead>
              <tr>
                <th className="wide-column">Name</th>
                <th>ID</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>{`${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`}</td>
                  <td>{employee.personalDetails?.fullId || 'N/A'}</td>
                  <td>{employee.personalDetails?.email || 'N/A'}</td>
                  <td>{employee.personalDetails?.phone || 'N/A'}</td>
                  <td>
                    <button
                      className="edit-button"
                      onClick={() => setSelectedEmployee(employee)}
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <>
          <button onClick={handleBack} className="back-btn" style={{ marginBottom: '15px' }}>
            ← Back to List
          </button>
          <h2 style={{ marginBottom: '20px' }}>
            Profile For Employee "{selectedEmployee.personalDetails?.firstName} {selectedEmployee.personalDetails?.lastName}"
          </h2>
          {renderEmployeeCard(selectedEmployee)}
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
                onClick={() => exportToPDF(selectedEmployee)}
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

export default EmployeeDetails;
