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

const RegisterEmployee = ({ editData, onBack }) => {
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
      address: '',
      maritalStatus: '',
      dependents: ''
    },
    educationDetails: {
      highestQualification: '',
      certifications: '',
      institutionName: '',
      completionDate: ''
    },
    professionalInfo: {
      employmentHistory: '',
      responsibilitiesAchievements: '',
      employmentGaps: ''
    },
    employmentSpecifics: {
      positionApplied: '',
      desiredSalary: '',
      availability: ''
    },
    supportingDocuments: {
      saId: null,
      qualificationCertificates: null,
      psiraCertificate: null,
      policeClearance: null,
      workPermit: null,
      proofOfAddress: null,
      recentPoliceClearance: null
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

  // const handleClassSubjectChange = (e, index) => {
  //   const { name, value } = e.target;
  //   const updatedAssignments = [...formData.professionalInfo.classSubjectAssignments];
  //   updatedAssignments[index][name] = value;

  //   setFormData((prev) => ({
  //     ...prev,
  //     professionalInfo: {
  //       ...prev.professionalInfo,
  //       classSubjectAssignments: updatedAssignments
  //     }
  //   }));
  // };

  // const handleAddAssignment = () => {
  //   setFormData((prevData) => ({
  //     ...prevData,
  //     professionalInfo: {
  //       ...prevData.professionalInfo,
  //       classSubjectAssignments: [
  //         ...prevData.professionalInfo.classSubjectAssignments,
  //         { grade: '', subjects: '' }
  //       ]
  //     }
  //   }));
  // };

  const createNotification = async (employeeName) => {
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
      ? `updated employee (${employeeName})`
      : `added a new employee (${employeeName})`;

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
      'saId',
      'qualificationCertificates',
      'psiraCertificate',
      'policeClearance',
      'workPermit',
      'proofOfAddress',
      'recentPoliceClearance',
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
      // fallback in case files are used elsewhere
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

  const handleEmploymentSpecificsChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      employmentSpecifics: {
        ...prev.employmentSpecifics,
        [name]: value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const employeeDoc = {
        ...formData,
        personalDetails: {
          ...formData.personalDetails,
          fullId: formData.personalDetails.fullId || passportValue,
        },
        timestamp: serverTimestamp(),
      };

      if (isEditing && editData.id) {
        await setDoc(doc(db, 'employees', editData.id), employeeDoc);
      } else {
        await addDoc(collection(db, 'employees'), employeeDoc);
      }

      await createNotification(
        `${capitalizeWords(formData.personalDetails.firstName)} ${capitalizeWords(formData.personalDetails.lastName)}`
      );

      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: isEditing ? 'Employee updated successfully' : 'Employee added successfully',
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
            address: '',
            maritalStatus: '',
            dependents: ''
          },
          educationDetails: {
            highestQualification: '',
            certifications: '',
            institutionName: '',
            completionDate: ''
          },
          professionalInfo: {
            employmentHistory: '',
            responsibilitiesAchievements: '',
            employmentGaps: ''
          },
          employmentSpecifics: {
            positionApplied: '',
            desiredSalary: '',
            availability: ''
          },
          supportingDocuments: {
            saId: null,
            qualificationCertificates: null,
            psiraCertificate: null,
            policeClearance: null,
            workPermit: null,
            proofOfAddress: null,
            recentPoliceClearance: null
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
      Swal.fire({ icon: 'error', title: 'Error!', text: 'Failed to save employee.' });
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
          <h2 className="maroon-heading">ADD A NEW EMPLOYEE</h2>

          {/* ✅ Centered Note Paragraph */}
          <p style={{ textAlign: 'center', color: '#a94442', fontWeight: 'bold' }}>
            Note: This section doesn't include the registration of teachers, it's strictly for other employees.
          </p>

          <hr />
        </div>
      )}

      {/* Section 2: Personal Details */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Employee's Personal Details</h3>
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
              Email
            </label>
            <input
              type="email"
              name="email"
              data-section="personalDetails"
              value={formData.personalDetails.email}
              onChange={handleChange}
              placeholder="Enter Email (Optional)"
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
              placeholder="Enter Postal Address (Optional)"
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
              placeholder="Enter Street name, number, neighborhood, township, municipality, Etc"
              required
              className="full-input"
              style={{ height: "100px" }}
            ></textarea>
          </div>
        </div>

        {/* Marital Status + Dependents */}
        <div className="two-column">
          {/* Marital Status Dropdown */}
          <div className="field-wrapper">
            <label className="field-label">
              Marital Status <span className="required-asterisk">*</span>
            </label>
            <select
              name="maritalStatus"
              data-section="personalDetails"
              value={formData.personalDetails.maritalStatus}
              onChange={handleChange}
              required
              className="full-input"
            >
              <option value="">Select</option>
              <option value="single">Single</option>
              <option value="married">Married</option>
              <option value="divorced">Divorced</option>
              <option value="widowed">Widowed</option>
            </select>
          </div>

          {/* Number of Dependents */}
          <div className="field-wrapper">
            <label className="field-label">
              Number of Dependents <span className="required-asterisk">*</span>
            </label>
            <input
              type="number"
              name="dependents"
              data-section="personalDetails"
              value={formData.personalDetails.dependents}
              onChange={handleChange}
              min="0"
              required
              placeholder="e.g., 0, 1, 2..."
              className="full-input"
            />
          </div>
        </div>
      </div>

      {/* Section: Education */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Education and Qualifications (Required)</h3>
        <hr />

        {/* Highest Qualification */}
        <div className="field-wrapper">
          <label className="field-label">
            Highest Educational Qualification <span className="required-asterisk">*</span>
          </label>
          <input
            type="text"
            name="highestQualification"
            value={formData.educationDetails.highestQualification}
            onChange={handleEducationChange}
            placeholder="e.g., Matric, NQF Level 4, ABET Certificate"
            required
            className="full-input"
            data-section="educationDetails"
          />
        </div>

        {/* Relevant Skills / Certifications */}
        <div className="field-wrapper">
          <label className="field-label">
            Relevant Skills / Certifications <span className="required-asterisk">*</span>
          </label>
          <textarea
            name="certifications"
            value={formData.educationDetails.certifications}
            onChange={handleEducationChange}
            placeholder="List certificates: Food handling, PSIRA, Computer Literacy, etc."
            required
            className="full-input"
            data-section="educationDetails"
            style={{ height: '100px' }}
          ></textarea>
        </div>

        {/* Institution Name and Date of Completion */}
        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">
              Name of Institution <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="institutionName"
              value={formData.educationDetails.institutionName}
              onChange={handleEducationChange}
              placeholder="Institution where qualification was obtained"
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>

          <div className="field-wrapper">
            <label className="field-label">
              Date of Completion <span className="required-asterisk">*</span>
            </label>
            <input
              type="date"
              name="completionDate"
              value={formData.educationDetails.completionDate}
              onChange={handleEducationChange}
              required
              className="full-input"
              data-section="educationDetails"
            />
          </div>
        </div>
      </div>

      {/* ===== PROFESSIONAL INFO SECTION ===== */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Work Experience (Required)</h3>
        <hr />

        {/* Employment History */}
        <div className="field-wrapper">
          <label className="field-label">
            Employment History <span className="required-asterisk">*</span>
          </label>
          <textarea
            name="employmentHistory"
            value={formData.professionalInfo.employmentHistory}
            onChange={handleProfessionalChange}
            placeholder="List previous employers, positions held, dates of employment, reasons for leaving"
            required
            className="full-input"
            data-section="professionalInfo"
            style={{ height: "120px" }}
          ></textarea>
        </div>

        {/* Key Responsibilities & Achievements */}
        <div className="field-wrapper">
          <label className="field-label">
            Key Responsibilities and Achievements <span className="required-asterisk">*</span>
          </label>
          <textarea
            name="responsibilitiesAchievements"
            value={formData.professionalInfo.responsibilitiesAchievements}
            onChange={handleProfessionalChange}
            placeholder="Highlight roles and notable achievements relevant to the position"
            required
            className="full-input"
            data-section="professionalInfo"
            style={{ height: "120px" }}
          ></textarea>
        </div>

        {/* Gaps in Employment */}
        <div className="field-wrapper">
          <label className="field-label">
            Any Gaps in Employment <span className="required-asterisk">*</span>
          </label>
          <textarea
            name="employmentGaps"
            value={formData.professionalInfo.employmentGaps}
            onChange={handleProfessionalChange}
            placeholder="Explain any significant periods not employed"
            required
            className="full-input"
            data-section="professionalInfo"
            style={{ height: "100px" }}
          ></textarea>
        </div>
      </div>

      {/* Employment Specifics */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Employment Specifics (Required)</h3>
        <hr />

        <div className="two-column">
          {/* Position Applied For */}
          <div className="field-wrapper">
            <label className="field-label">
              Position Applied For <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="positionApplied"
              value={formData.employmentSpecifics.positionApplied}
              onChange={handleEmploymentSpecificsChange}
              placeholder="e.g., School Cook, Cleaner, Security Guard"
              required
              className="full-input"
              data-section="employmentSpecifics"
            />
          </div>

          {/* Desired Salary */}
          <div className="field-wrapper">
            <label className="field-label">
              Salary Expectations <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="desiredSalary"
              value={formData.employmentSpecifics.desiredSalary}
              onChange={handleEmploymentSpecificsChange}
              placeholder="e.g., R5000 per month (Ask Employee)"
              required
              className="full-input"
              data-section="employmentSpecifics"
            />
          </div>
        </div>

        {/* Availability to Start */}
        <div className="field-wrapper">
          <label className="field-label">
            Availability to Start <span className="required-asterisk">*</span>
          </label>
          <input
            type="date"
            name="availability"
            value={formData.employmentSpecifics.availability}
            onChange={handleEmploymentSpecificsChange}
            required
            className="medium-field"
            data-section="employmentSpecifics"
          />
        </div>
      </div>

      {/* Section: Supporting Docs */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Supporting Documents (Upload Only Required)</h3>
        <hr />

        <p className="maroon-left-heading">
          Please upload certified copies (not older than 3–6 months)
        </p>

        <div className="two-column">
          {/* South African ID (both sides) */}
          <div className="field-wrapper">
            <label className="field-label">Employee ID / Passport</label>
            <input
              type="file"
              name="saId"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Qualification Certificates / Diplomas */}
          <div className="field-wrapper">
            <label className="field-label">Qualification Certificates</label>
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
          {/* PSIRA Certificate */}
          <div className="field-wrapper">
            <label className="field-label">PSIRA Certificate (for security personnel)</label>
            <input
              type="file"
              name="psiraCertificate"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Police Clearance */}
          <div className="field-wrapper">
            <label className="field-label">SAPS Criminal Records Clearance certificate</label>
            <input
              type="file"
              name="policeClearance"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        <div className="two-column">
          {/* Work Permit / Visa */}
          <div className="field-wrapper">
            <label className="field-label">Valid Work Permit / Visa (if applicable)</label>
            <input
              type="file"
              name="workPermit"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>

          {/* Proof of Address */}
          <div className="field-wrapper">
            <label className="field-label">Proof of Address (e.g., utility bill)</label>
            <input
              type="file"
              name="proofOfAddress"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>

        <div className="two-column">
          {/* SAPS Police Clearance Certificate - emphasized again */}
          <div className="field-wrapper">
            <label className="field-label">
              SAPS Clearance due to children safety regulations at School (not older than 3 months)
            </label>
            <input
              type="file"
              name="recentPoliceClearance"
              onChange={handleFileChange}
              className="full-input"
              data-section="supportingDocuments"
            />
          </div>
        </div>
      </div>

      {/* ===== OTHER DETAILS SECTION ===== */}
      <div className="section white-box">
        <h3 className="maroon-left-heading">Other Details (Optional)</h3>
        <hr />

        <div className="two-column">
          <div className="field-wrapper">
            <label className="field-label">Banking Details</label>
            <input
              type="text"
              name="bankDetails"
              value={formData.otherDetails.bankDetails}
              onChange={handleOtherChange}
              placeholder="Account Number & Bank Name"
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
            <label className="field-label">Emergency Contact</label>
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

export default RegisterEmployee;
