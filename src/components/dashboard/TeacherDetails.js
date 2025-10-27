import React, { useEffect, useState } from 'react';
import '../dashboardCSS/LearnersParents.css';
import { FaUserCircle } from 'react-icons/fa';
// import { getFirestore, collection, getDocs } from 'firebase/firestore';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import shermitexLogo from '../../images/shermitex_global.jpg';
import phoneIcon from '../../images/phone.png';
import whatsappIcon from '../../images/whatsapp.png';
import emailIcon from '../../images/email2.png';
import webIcon from '../../images/web.png';
import locationIcon from '../../images/location.png';
// import shermitexLogo from "./images/shermitex_global.jpg"; // ✅ import logo

import { 
  getFirestore, 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  query, 
  where, 
  addDoc, 
  serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const TeacherDetails = ({ selectedTeacher: propTeacher, onBack }) => {
  const [teachers, setTeachers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState(propTeacher || null);

  useEffect(() => {
    if (propTeacher) return;
    const fetchTeachers = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'teachers'));
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setTeachers(list);
      } catch (error) {
        console.error('Error fetching teachers:', error);
        Swal.fire('Error', 'Could not load teachers.', 'error');
      }
    };

    fetchTeachers();
  }, [propTeacher]);

  const handleBack = () => {
    if (onBack) onBack();
    else setSelectedTeacher(null);
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`.toLowerCase();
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

  const renderTeacherCard = (teacher) => {
    const personal = teacher.personalDetails || {};
    const education = teacher.educationDetails || {};
    const professional = teacher.professionalInfo || {};
    const other = teacher.otherDetails || {};
    const docs = teacher.supportingDocuments || {};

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
      'Address': personal.address,
      'Postal Address': personal.postalAddress,
    };

    const educationMap = {
      'University': education.university,
      'Degree': education.degree,
      'Qualification Name': education.qualificationName,
      'Specialization': education.specialization,
      'Start Date': education.startDate,
      'End Date': education.endDate,
      'Institution Number': education.institutionNumber,
      'City': education.city,
      'Province': education.province,
    };

    const professionalMap = {
      'SACE Registration': professional.saceRegistration,
      'Previous Teaching Experience': professional.teachingExperience,
      'Previous Schools': professional.previousSchools,
      'Previous Employment Start': professional.employmentStart,
      'Previous Employment End': professional.employmentEnd,
      'Previous Subjects Taught': professional.subjectsTaught,
      'Previous Specialization': professional.specialization,
      'New Class & Subjects Assigned': professional.classSubjectAssignments?.length
        ? professional.classSubjectAssignments.map((assignment, index) => 
            `• ${assignment.grade}: ${assignment.subjects}`).join('\n')
        : 'None assigned',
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
      'Identity Document': docs.identityDocument,
      'Qualification Certificates': docs.qualificationCertificates,
      'Transcripts': docs.transcripts,
      'SACE Proof': docs.saceProof,
      'Police Clearance': docs.policeClearance,
      'Work Permit': docs.workPermit,
      'Employment Proof': docs.employmentProof,
      'SAQA': docs.saqa,
      'DBE': docs.dbe,
    };

    return (
      <>
        {renderCard('Personal Details', personalMap)}
        {renderCard('Education & Qualifications', educationMap)}
        {renderCard('Work Experience', professionalMap)}
        {renderCard('Other Details', otherMap)}
        {renderCard('Supporting Documents (Attachments)', documentMap)}
      </>
    );
  };

  const createNotification = async (teacherName) => {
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
          action: `exported details ${teacherName}`,
          timestamp: serverTimestamp(),
          image: user.photoURL || null,
          read: false,
      });
      } catch (e) {
      console.warn('Notification error:', e);
      }
  };

  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  //Export button snippet
  // Helper: convert imported image into Base64
  const loadImageAsBase64 = (url) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/jpeg")); // ✅ match .jpg extension
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  const exportToPDF = async () => {
    const { value: pwd } = await Swal.fire({
      title: "Enter admin password to export",
      input: "password",
      inputPlaceholder: "Password",
      showCancelButton: true,
      inputAttributes: { autocapitalize: "off" },
    });

    if (pwd !== "chantel@22")
      return Swal.fire("Wrong password", "", "error");

    const confirm = await Swal.fire({
      icon: "question",
      title: "Export Teacher Profile?",
      text: "This will generate a PDF of this teacher's profile details.",
      showCancelButton: true,
      confirmButtonText: "Export",
    });

    if (!confirm.isConfirmed) return;

    // === Prepare PDF ===
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const CONTENT_START_Y = 60; // safe margin below header line

    const base64Logo = await loadImageAsBase64(shermitexLogo);

    // === HEADER + FOOTER ===
    const addHeaderFooter = () => {
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // === HEADER ===
      // 1) Main maroon badge
      doc.setFillColor(128, 0, 0);
      const headerShape = [
        [80, 5],
        [pageWidth - 15, 10],
        [pageWidth - 15, 36],
        [60, 36],
        [70, 20],
      ];
      doc.lines(headerShape, 0, 0, [1, 1], "F");

      // 2) Thin accent line
      doc.setFillColor(128, 0, 0);
      doc.rect(0, 50, pageWidth, 2, "F");

      // 3) Logo
      doc.addImage(base64Logo, "JPEG", 15, 12, 30, 30);

      // 4) Academy name + slogan
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("SHERMITEX GLOBAL ACADEMY", 85, 22);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Pioneering Excellence", 85, 28);

      // 5) Contact info (inside header badge, pushed down + smaller)
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8); // smaller
      const contactX = pageWidth - 20;
      let contactY = 25; // start lower inside the badge
      const lineSpacing = 4;

      doc.text("+27 781 572 388 | +27 781 572 388", contactX, contactY, {
        align: "right",
      });
      contactY += lineSpacing;
      doc.text("info@shermitexglobalacademy.co.za", contactX, contactY, {
        align: "right",
      });
      contactY += lineSpacing;
      doc.text("www.shermitexglobalacademy.co.za", contactX, contactY, {
        align: "right",
      });
      contactY += lineSpacing;
      doc.text("286 Pretorius st, Pretoria Central", contactX, contactY, {
        align: "right",
      });

      // 6) VOI code (bottom-left inside badge, smaller + bold)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text("VOI SGA001", 15, 46); // closer to accent line

      // === FOOTER ===
      doc.setFillColor(102, 0, 0);
      doc.rect(0, pageHeight - 15, pageWidth, 15, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.text(
        `Shermitex Global Academy © ${new Date().getFullYear()}`,
        pageWidth / 2,
        pageHeight - 5,
        { align: "center" }
      );
    };

    // === Add header/footer to first page ===
    addHeaderFooter();

    // === Page Content ===
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text(
      `Teacher Profile: ${selectedTeacher.personalDetails?.firstName || ""} ${
        selectedTeacher.personalDetails?.lastName || ""
      }`,
      14,
      CONTENT_START_Y
    );

    // === Sections setup ===
    const personal = selectedTeacher.personalDetails || {};
    const education = selectedTeacher.educationDetails || {};
    const professional = selectedTeacher.professionalInfo || {};
    const other = selectedTeacher.otherDetails || {};
    const docs = selectedTeacher.supportingDocuments || {};

    const personalMap = {
      "Full Name": `${personal.firstName || ""} ${personal.lastName || ""}`,
      "ID Type": personal.idType,
      "Full ID": personal.fullId,
      Gender: personal.gender,
      "Date of Birth": personal.dob,
      Race: personal.race,
      Nationality: personal.nationality,
      "Place of Birth": personal.pob,
      Email: personal.email,
      Phone: personal.phone,
      "Alternate Phone": personal.altPhone,
      Address: personal.address,
      "Postal Address": personal.postalAddress,
    };

    const educationMap = {
      University: education.university,
      Degree: education.degree,
      "Qualification Name": education.qualificationName,
      Specialization: education.specialization,
      "Start Date": education.startDate,
      "End Date": education.endDate,
      "Institution Number": education.institutionNumber,
      City: education.city,
      Province: education.province,
    };

    const professionalMap = {
      "SACE Registration": professional.saceRegistration,
      "Previous Teaching Experience": professional.teachingExperience,
      "Previous Schools": professional.previousSchools,
      "Previous Employment Start": professional.employmentStart,
      "Previous Employment End": professional.employmentEnd,
      "Previous Subjects Taught": professional.subjectsTaught,
      "Previous Specialization": professional.specialization,
      "New Class & Subjects Assigned": professional.classSubjectAssignments?.length
        ? professional.classSubjectAssignments
            .map((assignment) => `• ${assignment.grade}: ${assignment.subjects}`)
            .join("\n")
        : "None assigned",
    };

    const otherMap = {
      "Bank Details": other.bankDetails,
      "Tax Number": other.taxNumber,
      "Emergency Contact": other.emergencyContact,
      "Medical Info": other.medicalInfo,
      "Criminal Record": other.criminalRecord,
      References: other.references,
    };

    const documentMap = {
      "Identity Document": docs.identityDocument || "N/A",
      "Qualification Certificates": docs.qualificationCertificates || "N/A",
      Transcripts: docs.transcripts || "N/A",
      "SACE Proof": docs.saceProof || "N/A",
      "Police Clearance": docs.policeClearance || "N/A",
      "Work Permit": docs.workPermit || "N/A",
      "Employment Proof": docs.employmentProof || "N/A",
      SAQA: docs.saqa || "N/A",
      DBE: docs.dbe || "N/A",
    };

    const sections = [
      { title: "Personal Details", data: personalMap },
      { title: "Education & Qualifications", data: educationMap },
      { title: "Work Experience", data: professionalMap },
      { title: "Other Details", data: otherMap },
      { title: "Supporting Documents", data: documentMap },
    ];

    let y = CONTENT_START_Y + 10;

    sections.forEach((section) => {
      if (section.title === "Work Experience") {
        doc.addPage();
        addHeaderFooter();
        y = CONTENT_START_Y;
      }

      doc.setFontSize(12);
      doc.text(section.title, 14, y);
      y += 5;

      const rows = Object.entries(section.data).map(([label, value]) => [
        label,
        typeof value === "string" ? value : JSON.stringify(value || "N/A"),
      ]);

      doc.autoTable({
        startY: y,
        head: [["Field", "Value"]],
        body: rows,
        styles: { fontSize: 8 },
        margin: { top: 10, left: 14, right: 14 },
        theme: "grid",
        didDrawPage: () => {
          addHeaderFooter();
        },
      });

      y = doc.lastAutoTable.finalY + 10;
    });

    // === Save file ===
    doc.save("teacher_profile.pdf");

    // === Notify after saving ===
    await createNotification(
      `${selectedTeacher.personalDetails?.firstName || ""} ${
        selectedTeacher.personalDetails?.lastName || ""
      }`
    );
  };

  return (
    <div className="learners-parents-container">
      {!selectedTeacher ? (
        <>
          <h2>All Teachers</h2>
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
                {filteredTeachers.slice(0, 5).map((teacher, index) => {
                  const fullName = `${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`;
                  return (
                    <li
                      key={index}
                      onClick={() => {
                        setSearchTerm(fullName);
                        setActiveSearch(fullName);
                        setShowSuggestions(false);
                        setSelectedTeacher(teacher);
                      }}
                      className="suggestion-item"
                    >
                      <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                      {fullName} – {teacher.personalDetails?.fullId}
                    </li>
                  );
                })}
                {filteredTeachers.length === 0 && (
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
              {filteredTeachers.map((teacher) => (
                <tr key={teacher.id}>
                  <td>{`${teacher.personalDetails?.firstName || ''} ${teacher.personalDetails?.lastName || ''}`}</td>
                  <td>{teacher.personalDetails?.fullId || 'N/A'}</td>
                  <td>{teacher.personalDetails?.email || 'N/A'}</td>
                  <td>{teacher.personalDetails?.phone || 'N/A'}</td>
                  <td>
                    <button
                      className="edit-button"
                      onClick={() => setSelectedTeacher(teacher)}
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
            Profile For Teacher "{selectedTeacher.personalDetails?.firstName} {selectedTeacher.personalDetails?.lastName}"
          </h2>
          {renderTeacherCard(selectedTeacher)}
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

export default TeacherDetails;
