import React, { useState, useRef, useEffect } from 'react';
import '../dashboardCSS/AddTeacher.css';
import Swal from 'sweetalert2';
import { FaUserCircle } from 'react-icons/fa';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  getDoc,
  query,
  where,
  serverTimestamp,
  setDoc,
  doc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

const AddNewTeacher = ({ editData, onBack }) => {
  const isEditing = Boolean(editData);

  const [formData, setFormData] = useState(editData || {
    personalDetails: {
      firstName: '',
      lastName: '',
      idType: '',
      fullId: '',
      gender: '',
      dob: '',
      race: '',
      nationality: '',
      pob: '',
      email: '',
      phone: '',
      altPhone: '',
      photo: null,
      postalAddress: '',
      address: ''
    },
    educationDetails: {
      university: '',
      qualificationName: '',
      startDate: '',
      endDate: '',
      institutionNumber: '',
      degree: '',
      specialization: '',
      city: '',
      province: ''
    },
    professionalInfo: {
      saceRegistration: '',
      teachingExperience: '',
      previousSchools: '',
      employmentStart: '',
      employmentEnd: '',
      subjectsTaught: '',
      specialization: '',
      classSubjectAssignments: [
        {
          grade: '',
          subjects: ''
        }
      ]
    },
    supportingDocuments: {
      identityDocument: null,
      qualificationCertificates: null,
      transcripts: null,
      saceProof: null,
      policeClearance: null,
      workPermit: null,
      employmentProof: null,
      saqa: null,
      dbe: null
    },
    otherDetails: {
      bankDetails: '',
      taxNumber: '',
      emergencyContact: '',
      medicalInfo: '',
      criminalRecord: '',
      references: ''
    }
  });

  const [idType, setIdType] = useState(editData?.personalDetails?.idType || '');
  const [passportValue, setPassportValue] = useState('');
  const [joinedId, setJoinedId] = useState('');
  const idRefs = useRef([]);

  useEffect(() => {
    idRefs.current = [];
  
    if (editData) {
      setFormData(editData);
      const idTypeFromData = editData.personalDetails?.idType || '';
      setIdType(idTypeFromData);
  
      const fullId = editData.personalDetails?.fullId || '';
  
      if (idTypeFromData === 'passport') {
        setPassportValue(fullId);
      } else if (idTypeFromData === 'sa' || idTypeFromData === 'asylum') {
        setJoinedId(fullId);
        const idDigits = fullId.split('');
        setTimeout(() => {
          idDigits.forEach((digit, idx) => {
            if (idRefs.current[idx]) {
              idRefs.current[idx].value = digit;
            }
          });
        }, 100); // Delay to ensure refs are attached
      }
    }
  }, [editData]);
  

  const capitalize = (text) =>
    typeof text === 'string' && text.length > 0
      ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
      : '';

  const capitalizeWords = (text) =>
    typeof text === 'string'
      ? text.replace(/\b\w+/g, (word) => capitalize(word))
      : '';

  const formatPhoneNumber = (value) => {
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';
    return digits.startsWith('0') ? '+27' + digits.slice(1) : '+' + digits;
  };

  const handleChange = (e) => {
    const { name, value, dataset, type, tagName } = e.target;
    const section = dataset.section;

    let formattedValue = value;
    const isDropdown = tagName === 'SELECT';
    const isEmailField = name.toLowerCase().includes('email');
    const isPhoneField = name.toLowerCase().includes('phone');
    const isRadio = type === 'radio';

    if (!isDropdown && !isEmailField && !isRadio) {
      formattedValue = isPhoneField ? formatPhoneNumber(value) : capitalizeWords(value);
    }

    if (section) {
      setFormData((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [name]: formattedValue,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: formattedValue,
      }));
    }
  };

  const handleClassSubjectChange = (e, index) => {
    const { name, value } = e.target;
    const updatedAssignments = [...formData.professionalInfo.classSubjectAssignments];
    updatedAssignments[index][name] = value;

    setFormData((prev) => ({
      ...prev,
      professionalInfo: {
        ...prev.professionalInfo,
        classSubjectAssignments: updatedAssignments
      }
    }));
  };

  const handleAddAssignment = () => {
    setFormData((prevData) => ({
      ...prevData,
      professionalInfo: {
        ...prevData.professionalInfo,
        classSubjectAssignments: [
          ...prevData.professionalInfo.classSubjectAssignments,
          { grade: '', subjects: '' }
        ]
      }
    }));
  };

  const createNotification = async (teacherName) => {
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
      ? `updated teacher (${teacherName})`
      : `added a new teacher (${teacherName})`;

    await addDoc(collection(db, 'notifications'), {
      user: `${capitalize(role)}: ${username}`,
      action,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false,
    });
  };

  const handleIdTypeChange = (e) => {
    const value = e.target.value;
    setIdType(value);
    setFormData((prev) => ({
      ...prev,
      personalDetails: {
        ...prev.personalDetails,
        idType: value,
        fullId: '',
      },
    }));
    setJoinedId('');
    setPassportValue('');
  
    idRefs.current.forEach((input) => {
      if (input) input.value = '';
    });
  };
  
  const getIdLabel = () => {
    switch (idType) {
      case 'sa':
        return 'SA ID Number:';
      case 'passport':
        return 'Passport Number:';
      case 'asylum':
        return 'Asylum Number:';
      default:
        return 'ID Number:';
    }
  };

  const updateJoinedId = () => {
    const id = idRefs.current.map(input => input?.value || '').join('');
    setJoinedId(id);
    setFormData(prev => ({
      ...prev,
      personalDetails: {
        ...prev.personalDetails,
        fullId: id,
      }
    }));
  };
  
  const handleIdInput = (e, index) => {
    const value = e.target.value;
    if (value.length <= 1) {
      if (idRefs.current[index]) idRefs.current[index].value = value;
      updateJoinedId();
    }
    if (value.length === 1 && index < (idType === 'sa' ? 12 : 14)) {
      idRefs.current[index + 1]?.focus();
    }
  };
  
  const handleBackspace = (e, index) => {
    if (e.key === 'Backspace' && !e.target.value && index > 0) {
      idRefs.current[index - 1]?.focus();
    }
  };
  
  const handleEducationChange = (e) => {
    const { name, value, type, tagName } = e.target;
    let formattedValue = value;
  
    if (type === 'text' || tagName === 'INPUT') {
      if (name.toLowerCase().includes('phone')) {
        formattedValue = formatPhoneNumber(value);
      } else {
        formattedValue = capitalizeWords(value);
      }
    }
  
    setFormData((prev) => ({
      ...prev,
      educationDetails: {
        ...prev.educationDetails,
        [name]: formattedValue,
      },
    }));
  };
  
  const handleProfessionalChange = (e) => {
    const { name, value, tagName } = e.target;
  
    const processedValue =
      name.toLowerCase() === 'email' || tagName === 'SELECT'
        ? value
        : capitalizeWords(value);
  
    setFormData((prev) => ({
      ...prev,
      professionalInfo: {
        ...prev.professionalInfo,
        [name]: processedValue,
      },
    }));
  };
  
  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const supportingDocsFields = [
      'identityDocument',
      'qualificationCertificates',
      'transcripts',
      'saceProof',
      'policeClearance',
      'workPermit',
      'employmentProof',
      'saqa',
      'dbe',
    ];
  
    if (supportingDocsFields.includes(name)) {
      setFormData((prev) => ({
        ...prev,
        supportingDocuments: {
          ...prev.supportingDocuments,
          [name]: files[0] || null,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: files[0],
      }));
    }
  };
  
  const handleOtherChange = (e) => {
    const { name, value, tagName } = e.target;
    if (!name) return;
  
    const processedValue =
      name === 'email' || tagName === 'SELECT' ? value : capitalizeWords(value);
  
    setFormData((prev) => ({
      ...prev,
      otherDetails: {
        ...prev.otherDetails,
        [name]: processedValue,
      },
    }));
  };
  

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const teacherDoc = {
        ...formData,
        personalDetails: {
          ...formData.personalDetails,
          fullId: formData.personalDetails.fullId || passportValue,
        },
        timestamp: serverTimestamp(),
      };

      if (isEditing && editData.id) {
        await setDoc(doc(db, 'teachers', editData.id), teacherDoc);
      } else {
        await addDoc(collection(db, 'teachers'), teacherDoc);
      }

      await createNotification(
        `${capitalizeWords(formData.personalDetails.firstName)} ${capitalizeWords(formData.personalDetails.lastName)}`
      );

      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: isEditing ? 'Teacher updated successfully' : 'Teacher added successfully',
      });

      if (!isEditing) {
        setFormData({
          personalDetails: {
            firstName: '',
            lastName: '',
            idType: '',
            fullId: '',
            gender: '',
            dob: '',
            race: '',
            nationality: '',
            pob: '',
            email: '',
            phone: '',
            altPhone: '',
            photo: null,
            postalAddress: '',
            address: ''
          },
          educationDetails: {
            university: '',
            qualificationName: '',
            startDate: '',
            endDate: '',
            institutionNumber: '',
            degree: '',
            specialization: '',
            city: '',
            province: ''
          },
          professionalInfo: {
            saceRegistration: '',
            teachingExperience: '',
            previousSchools: '',
            employmentStart: '',
            employmentEnd: '',
            subjectsTaught: '',
            specialization: '',
            classSubjectAssignments: [
              {
                grade: '',
                subjects: ''
              }
            ]
          },
          supportingDocuments: {
            identityDocument: null,
            qualificationCertificates: null,
            transcripts: null,
            saceProof: null,
            policeClearance: null,
            workPermit: null,
            employmentProof: null,
            saqa: null,
            dbe: null
          },
          otherDetails: {
            bankDetails: '',
            taxNumber: '',
            emergencyContact: '',
            medicalInfo: '',
            criminalRecord: '',
            references: ''
          }
        });
        setPassportValue('');
        setJoinedId('');
        setIdType('');
        idRefs.current.forEach(ref => ref && (ref.value = ''));
      }

      if (onBack) onBack();

    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to save teacher.' });
      console.error(err);
    }
  };

  return (
    <form className="add-teacher-container" onSubmit={handleSubmit}>
      {onBack && (
        <button type="button" onClick={onBack} className="back-btn" style={{ marginBottom: '15px' }}>
          ← Back to List
        </button>
      )}

      {isEditing ? (
        <div className="section-header">
          <span className="section-header-text">
            Editing - ( {formData.personalDetails?.firstName} {formData.personalDetails?.lastName}'s ) Details
          </span>
        </div>
      ) : (
        <div className="section white-box center-heading">
          <h2 className="maroon-heading">ADD A NEW TEACHER</h2>
        </div>
      )}

      {/* Section 2: Personal Details */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Teacher's Personal Details</h3>
        <hr />

        {/* Full Name */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              First Name <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="firstName"
              data-section="personalDetails"
              value={formData.personalDetails.firstName}
              onChange={handleChange}
              required
              placeholder="Enter First Name"
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Last Name <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="lastName"
              data-section="personalDetails"
              value={formData.personalDetails.lastName}
              onChange={handleChange}
              required
              placeholder="Enter Last Name"
              className="full-input"
            />
          </div>
        </div>

        {/* DOB + Race */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Date of Birth <span className="required-asterisk">*</span>
            </label>
            <input
              type="date"
              name="dob"
              data-section="personalDetails"
              value={formData.personalDetails.dob}
              onChange={handleChange}
              required
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Race <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="race"
              data-section="personalDetails"
              value={formData.personalDetails.race}
              onChange={handleChange}
              required
              placeholder="eg: African, Asian, Coloured, White etc"
              className="full-input"
            />
          </div>
        </div>

        {/* ID Type + Gender Row */}
        <div className="two-column">
          {/* ID Type Dropdown Only */}
          <div className="field-wrapper">
            <label className="field-label">
              ID Type <span className="required-asterisk">*</span>
            </label>
            <select
              name="idType"
              value={idType}
              onChange={handleIdTypeChange}
              required
              className="full-input"
            >
              <option value="">Select</option>
              <option value="sa">South African ID</option>
              <option value="passport">Passport No</option>
              <option value="asylum">Asylum No</option>
            </select>
          </div>

          {/* Gender */}
          <div className="field-wrapper">
            <label className="field-label">
              Gender <span className="required-asterisk">*</span>
            </label>
            <div className="gender-options">
              <label>
                <input
                  type="radio"
                  value="male"
                  name="gender"
                  data-section="personalDetails"
                  onChange={handleChange}
                  checked={formData.personalDetails?.gender === 'male'}
                  required
                /> Male
              </label>
              <label>
                <input
                  type="radio"
                  value="female"
                  name="gender"
                  data-section="personalDetails"
                  onChange={handleChange}
                  checked={formData.personalDetails?.gender === 'female'}
                /> Female
              </label>
            </div>
          </div>
        </div>

        {/* ID Boxes / Passport Field */}
        {idType && (
          <div className="field-wrapper" style={{ marginTop: '10px' }}>
            <label className="field-label">
              {getIdLabel()} <span className="required-asterisk">*</span>
            </label>

            {idType === 'passport' ? (
              <input
                type="text"
                value={passportValue}
                onChange={(e) => {
                  const val = e.target.value;
                  setPassportValue(val);
                  setFormData(prev => ({
                    ...prev,
                    personalDetails: {
                      ...prev.personalDetails,
                      fullId: val,
                    },
                  }));
                }}
                required
                className="full-input"
                placeholder="Enter passport number"
              />
            ) : (
              <div className="id-boxes">
                {Array.from({ length: idType === 'sa' ? 13 : 15 }).map((_, index) => (
                  <input
                    key={index}
                    maxLength="1"
                    ref={el => idRefs.current[index] = el}
                    onChange={(e) => handleIdInput(e, index)}
                    onKeyDown={(e) => handleBackspace(e, index)}
                    required
                    className="id-box"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Nationality + Place of Birth */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Nationality <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="nationality"
              data-section="personalDetails"
              value={formData.personalDetails.nationality}
              onChange={handleChange}
              required
              placeholder="Enter Nationality"
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Place of Birth <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="pob"
              data-section="personalDetails"
              value={formData.personalDetails.pob}
              onChange={handleChange}
              placeholder="Enter Place of Birth"
              required
              className="full-input"
            />
          </div>
        </div>

        {/* Emails + Phone Numbers */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Email <span className="required-asterisk">*</span>
            </label>
            <input
              type="email"
              name="email"
              data-section="personalDetails"
              value={formData.personalDetails.email}
              onChange={handleChange}
              placeholder="Enter Email"
              required
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Primary Phone Number <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="phone"
              data-section="personalDetails"
              value={formData.personalDetails.phone}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  personalDetails: {
                    ...prev.personalDetails,
                    phone: formatPhoneNumber(e.target.value),
                  },
                }))
              }
              placeholder="Primary Contact Number"
              required
              className="full-input"
            />
          </div>
        </div>

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Other Phone Numbers <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="altPhone"
              data-section="personalDetails"
              value={formData.personalDetails.altPhone}
              onChange={handleChange}
              placeholder="Alternative Contact Number (Required)"
              required
              className="full-input"
            />
          </div>

          {/* Photo Upload */}
          <div className="field-wrapper">
            <label className="field-label">
              Photo <span className="required-asterisk">*</span>
            </label>
            <div className="photo-upload">
              <div className="photo-box">
                <FaUserCircle size={60} />
              </div>
              <div className="photo-buttons">
                <button type="button" className="small-photo-btn">Choose Photo</button>
                <button type="button" className="small-photo-btn">Remove</button>
              </div>
            </div>
          </div>
        </div>

        {/* Postal + Residential Address */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Postal Address
            </label>
            <textarea
              name="postalAddress"
              data-section="personalDetails"
              value={formData.personalDetails.postalAddress}
              onChange={handleChange}
              placeholder="Enter Postal Address"
              className="full-input"
              style={{ height: "100px" }}
            ></textarea>
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Residential Address <span className="required-asterisk">*</span>
            </label>
            <textarea
              name="address"
              data-section="personalDetails"
              value={formData.personalDetails.address}
              onChange={handleChange}
              placeholder="Enter Residential Address"
              required
              className="full-input"
              style={{ height: "100px" }}
            ></textarea>
          </div>
        </div>
      </div>

      {/* Section: Education */}
      <div className="section white-box"> 
        <h3 className="maroon-left-heading">Teacher's Education Background</h3>
        <hr />

        {/* Institution and Qualification Name */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Institution Attended <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="university"
              value={formData.educationDetails.university}
              onChange={handleEducationChange}
              placeholder="Teacher's Institution Attended"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Qualification Name <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="qualificationName"
              value={formData.educationDetails.qualificationName}
              onChange={handleEducationChange}
              placeholder="e.g. Bachelor of Education (BEd)"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>
        </div>

        {/* Start/End Dates & Institution Phone */}
        <div className="two-column">
          <div className="field-wrapper small-date-group">
            <label className="field-label">
              Start Date <span className="required-asterisk">*</span>
            </label>
            <input
              type="date"
              name="startDate"
              value={formData.educationDetails.startDate}
              onChange={handleEducationChange}
              required
              className="small-date-input"
              data-section="educationDetails"
            />

            <label className="field-label" style={{ marginTop: '10px' }}>
              End Date <span className="required-asterisk">*</span>
            </label>
            <input
              type="date"
              name="endDate"
              value={formData.educationDetails.endDate}
              onChange={handleEducationChange}
              required
              className="small-date-input"
              data-section="educationDetails"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Institution Phone No. <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="institutionNumber"
              value={formData.educationDetails.institutionNumber}
              onChange={handleEducationChange}
              placeholder="Institution Phone Number"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>
        </div>

        {/* Degree & Specialization */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Highest Level Obtained <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="degree"
              value={formData.educationDetails.degree}
              onChange={handleEducationChange}
              placeholder="e.g. Master's in Education"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Specialization / Phases <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="specialization"
              value={formData.educationDetails.specialization}
              onChange={handleEducationChange}
              placeholder="e.g. Foundation Phase, FET Phase"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>
        </div>

        {/* City and Province */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              City <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="city"
              value={formData.educationDetails.city}
              onChange={handleEducationChange}
              placeholder="City Institution is located"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Province <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="province"
              value={formData.educationDetails.province}
              onChange={handleEducationChange}
              placeholder="Province Institution is located"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>
        </div>
      </div>

      {/* ===== PROFESSIONAL INFO SECTION ===== */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Professional Information</h3>
        <hr />

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">SACE Registration Details</label>
            <input
              type="text"
              name="saceRegistration"
              value={formData.professionalInfo.saceRegistration}
              onChange={handleProfessionalChange}
              placeholder="Enter SACE Registration Details (if any)"
              className="full-input"
              data-section="professionalInfo"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">Teaching Experience</label>
            <textarea
              name="teachingExperience"
              value={formData.professionalInfo.teachingExperience}
              onChange={handleProfessionalChange}
              placeholder="Summarize teaching experience"
              className="full-input"
              style={{ height: "100px" }}
              data-section="professionalInfo"
            ></textarea>
          </div>
        </div>

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Previous Schools Taught</label>
            <input
              type="text"
              name="previousSchools"
              value={formData.professionalInfo.previousSchools}
              onChange={handleProfessionalChange}
              placeholder="List of previous schools"
              className="full-input"
              data-section="professionalInfo"
            />
          </div>

          <div className="field-wrapper small-date-group">
            <label className="field-label">Employment Dates</label>
            <input
              type="date"
              name="employmentStart"
              value={formData.professionalInfo.employmentStart}
              onChange={handleProfessionalChange}
              className="small-date-input"
              data-section="professionalInfo"
            />
            <label className="field-label" style={{ marginTop: "10px" }}>To</label>
            <input
              type="date"
              name="employmentEnd"
              value={formData.professionalInfo.employmentEnd}
              onChange={handleProfessionalChange}
              className="small-date-input"
              data-section="professionalInfo"
            />
          </div>
        </div>

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Previous Grades & Subjects Taught</label>
            <input
              type="text"
              name="subjectsTaught"
              value={formData.professionalInfo.subjectsTaught}
              onChange={handleProfessionalChange}
              placeholder="e.g., Grade 5 Mathematics, Natural Science"
              className="full-input"
              data-section="professionalInfo"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">Areas of Specialization</label>
            <input
              type="text"
              name="specialization"
              value={formData.professionalInfo.specialization}
              onChange={handleProfessionalChange}
              placeholder="e.g., Foundation Phase, Life Sciences"
              className="full-input"
              data-section="professionalInfo"
            />
          </div>
        </div>

        {/* ✅ NEW ROW BELOW THE TWO-COLUMN */}
        <div className="field-wrapper">
          <label className="field-label">Assign New Class & Subjects:</label>
          {formData.professionalInfo.classSubjectAssignments.map((item, index) => (
            <div className="two-column" key={index} style={{ marginBottom: '10px' }}>
              <div className="field-wrapper">
                <label className="field-label">Assign A Grade:</label>
                <select
                  name="grade"
                  value={item.grade}
                  onChange={(e) => handleClassSubjectChange(e, index)}
                  className="full-input"
                >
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
              </div>

              <div className="field-wrapper">
                <label className="field-label">Assign Subjects:</label>
                <input
                  type="text"
                  name="subjects"
                  placeholder="e.g., Mathematics, English"
                  value={item.subjects}
                  onChange={(e) => handleClassSubjectChange(e, index)}
                  className="full-input"
                />
              </div>
            </div>
          ))}

          <button type="button" className="add-btn" onClick={handleAddAssignment}>
            + Add Another Assignment
          </button>
        </div>
      </div>

      {/* Section 4: Supporting Docs */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Supporting Documents</h3>
        <hr />

        <p className="maroon-left-heading">
          Please upload certified copies (not older than 3 months)
        </p>

        <div className="two-column">
          {/* Identity Document (Required) */}
          <div className="field-wrapper">
            <label className="field-label">
              Identity Document
            </label>
            <input
              type="file"
              name="identityDocument"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Qualification Certificates */}
          <div className="field-wrapper">
            <label className="field-label">Qualification Certificate(s)</label>
            <input
              type="file"
              name="qualificationCertificates"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        <div className="two-column">
          {/* Academic Transcripts */}
          <div className="field-wrapper">
            <label className="field-label">Academic Transcripts</label>
            <input
              type="file"
              name="transcripts"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Proof of SACE Registration */}
          <div className="field-wrapper">
            <label className="field-label">Proof of SACE Registration</label>
            <input
              type="file"
              name="saceProof"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        <div className="two-column">
          {/* Police Clearance */}
          <div className="field-wrapper">
            <label className="field-label">SAPS Clearance Certificate</label>
            <input
              type="file"
              name="policeClearance"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Work Permit */}
          <div className="field-wrapper">
            <label className="field-label">Work Permit (if applicable)</label>
            <input
              type="file"
              name="workPermit"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        <div className="two-column">
          {/* Proof of Employment or Pending Employment */}
          <div className="field-wrapper">
            <label className="field-label">Proof of Current Work</label>
            <input
              type="file"
              name="employmentProof"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* SAQA Evaluation Report */}
          <div className="field-wrapper">
            <label className="field-label">SAQA Evaluation Report</label>
            <input
              type="file"
              name="saqa"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        {/* DBE Evaluation */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Department of Basic Education Evaluation (Optional)
            </label>
            <input
              type="file"
              name="dbe"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>
      </div>

      {/* ===== OTHER DETAILS SECTION ===== */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Other Details</h3>
        <hr />

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Banking Details (Account Number & Bank Name)</label>
            <input
              type="text"
              name="bankDetails"
              value={formData.otherDetails.bankDetails}
              onChange={handleOtherChange}
              placeholder="e.g., 1234567890 - Capitec"
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">Tax Details (SARS Number)</label>
            <input
              type="text"
              name="taxNumber"
              value={formData.otherDetails.taxNumber}
              onChange={handleOtherChange}
              placeholder="e.g., SARS Tax Number"
              className="full-input"
            />
          </div>
        </div>

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Emergency Contact Information</label>
            <input
              type="text"
              name="emergencyContact"
              value={formData.otherDetails.emergencyContact}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  otherDetails: {
                    ...prev.otherDetails,
                    emergencyContact: capitalizeWords(e.target.value),
                  },
                }));
              }}
              placeholder="Name and Phone Number"
              className="full-input"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">Medical Info / Allergies</label>
            <input
              type="text"
              name="medicalInfo"
              value={formData.otherDetails.medicalInfo}
              onChange={handleOtherChange}
              placeholder="e.g., Asthma, Penicillin allergy"
              className="full-input"
            />
          </div>
        </div>

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Criminal Record Declaration</label>
            <textarea
              name="criminalRecord"
              value={formData.otherDetails.criminalRecord}
              onChange={handleOtherChange}
              placeholder="Declare any relevant details (if any)"
              rows="3"
              className="full-input"
            ></textarea>
          </div>

          <div className="field-wrapper">
            <label className="field-label">References (Previous Employers)</label>
            <textarea
              name="references"
              value={formData.otherDetails.references}
              onChange={handleOtherChange}
              placeholder="e.g., Principal John Doe, Tel: 012 345 6789"
              rows="3"
              className="full-input"
            ></textarea>
          </div>
        </div>
      </div>

      <div className="submit-area">
        <button type="submit" className="submit-btn">Submit</button>
      </div>
    </form>
  );
};

export default AddNewTeacher;
