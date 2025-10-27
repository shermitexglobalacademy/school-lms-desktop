import React, { useRef, useState, useEffect } from 'react';
import '../dashboardCSS/RegisterLearner.css';
import shermitexLogo from '../../images/shermitex_global.ico';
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
  Timestamp
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
// import { getAuth } from 'firebase/auth';
// import { Timestamp, collection } from 'firebase/firestore';

const db = getFirestore();
const auth = getAuth();
const storage = getStorage();

const RegisterLearner = () => {
  const idRefs = useRef([]);
  const [joinedId, setJoinedId] = useState("");
  const [passportValue, setPassportValue] = useState("");
  const [idType, setIdType] = useState("sa");
  const [isPaymentDisabled, setPaymentDisabled] = useState(false);

  const [formData, setFormData] = useState({
    // Grouped: Learner's Core Details
    learnerDetails: {
      surname: '',
      name: '',
      idType: 'sa',
      fullId: '',
      parentName: '',
      studentEmail: '',
      dateOfBirth: '',
      gender: '',
      grade: '',
      year: '',
      nationality: '',
      religion: '',
      race: '',
      homeLanguage: '',
      secondLanguage: '',
      photo: null
    },

    // Grouped: School Information
    schoolDetails: {
      schoolName: '',
      schoolGrade: '',
      schoolAddress: '',
      schoolContact: '',
      challenges: ''
    },

    // Grouped: Finance Info
    financeInfo: {
      registrationFee: 'R1200',
      schoolFees: '',
      uniform: '',
      stationery: '',
      textbooks: '',
      transport: '',
      aftercare: '',
      paymentType: ''
    },

    // Grouped: Medical Info
    medicalInfo: {
      doctorName: '',
      doctorContact: '',
      chronicIllness: '',
      hasAllergies: '',
      allergyDetails: '',
      medicalAidName: '',
      medicalAidNumber: '',
      mainMemberName: ''
    },

    // Parent 1 Details
    parent1: {
      title: '',
      surname: '',
      names: '',
      relationship: '',
      idType: '',
      fullId: '',
      homeAddress: '',
      workAddress: '',
      maritalStatus: '',
      occupation: '',
      homeWorkNumber: '',
      mobileNumber: '',
      email: '',
      preferredContact: ''
    },

    // Parent 2 Details
    parent2: {
      title: '',
      surname: '',
      names: '',
      relationship: '',
      idType: '',
      fullId: '',
      homeAddress: '',
      workAddress: '',
      maritalStatus: '',
      occupation: '',
      homeWorkNumber: '',
      mobileNumber: '',
      email: '',
      preferredContact: ''
    },

    // Emergency Contact
    emergencyContact: {
      surname: '',
      names: '',
      relationship: '',
      mobileNumber: '',
      workNumber: ''
    },

    // Account Responsible
    accountResponsible: {
      title: '',
      surname: '',
      names: '',
      relationship: '',
      idType: '',
      fullId: '',
      homeAddress: '',
      workAddress: '',
      maritalStatus: '',
      occupation: '',
      homeWorkNumber: '',
      mobileNumber: '',
      email: '',
      preferredContact: ''
    }
  });

  // Create Noifications
  const createNotification = async (studentName) => {
    const user = auth.currentUser;
    if (!user) return;

    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : 'user';

    let username = 'Unknown User';

    try {
      // Query usernames collection where 'email' field == user.email
      const usernamesQuery = query(
        collection(db, 'usernames'),
        where('email', '==', user.email)
      );
      const usernameSnapshot = await getDocs(usernamesQuery);

      if (!usernameSnapshot.empty) {
        const docSnap = usernameSnapshot.docs[0];
        username = docSnap.id; // Document ID is the name, e.g. "Brian Kabz"
      } else if (user.displayName) {
        username = user.displayName;
      } else {
        username = user.email;
      }
    } catch (error) {
      console.warn("Failed to fetch username from 'usernames' collection:", error);
      username = user.displayName || user.email || 'Unknown User';
    }

    try {
      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: `added a new student (${studentName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error("Failed to add notification:", error);
    }
  };

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  

  // Capitalize each word
  const capitalizeWords = (text) =>
    text.replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

  // Format phone numbers: 0601234567 → +27601234567
  const formatPhoneNumber = (value) => {
    const digits = value.replace(/\D/g, '');
    if (digits.startsWith('0')) {
      return '+27' + digits.slice(1);
    }
    return value;
  };

  // handle change
  const handleChange = (e) => {
    const { name, value, type } = e.target;
    const tag = e.target.tagName;

    // Enable/disable payment inputs
    if (name === "financeInfo.paymentType") {
      setPaymentDisabled(value === "not-paid");
    }

    // Detect field type
    const lowerName = name.toLowerCase();
    const isEmailField = lowerName.includes("email");
    const isPhoneField =
      lowerName.includes("number") ||
      lowerName.includes("contact") ||
      lowerName.includes("mobile") ||
      lowerName.includes("home/work") ||
      lowerName.includes("work");

    let updatedValue = value;

    // ✅ Skip formatting for radios and selects
    const skipFormatting = type === "radio" || tag === "SELECT";

    if (!skipFormatting && typeof value === "string") {
      if (!isEmailField) {
        updatedValue = capitalizeWords(value);
      }
      if (isPhoneField) {
        updatedValue = formatPhoneNumber(updatedValue);
      }
    }

    // Update nested fields
    const keys = name.split(".");
    setFormData((prev) => {
      const updated = structuredClone(prev);
      let current = updated;

      for (let i = 0; i < keys.length - 1; i++) {
        if (typeof current[keys[i]] !== "object" || current[keys[i]] === null) {
          current[keys[i]] = {};
        }
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = updatedValue;
      return updated;
    });
  };

  const handleIdTypeChange = (e) => {
    const value = e.target.value;
    setIdType(value);
    setFormData(prev => ({ ...prev, idType: value, fullId: '' }));
    setJoinedId("");
    setPassportValue("");
    idRefs.current.forEach(ref => ref && (ref.value = ""));
  };

  const handleIdInput = (e, index) => {
    const value = e.target.value;
    if (value.length <= 1) {
      idRefs.current[index].value = value;
      updateJoinedId();
    }
    if (value.length === 1 && index < (idType === "sa" ? 12 : 14)) {
      idRefs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (e, index) => {
    if (e.key === "Backspace" && !e.target.value && index > 0) {
      idRefs.current[index - 1]?.focus();
    }
  };

  const updateJoinedId = () => {
    const id = idRefs.current.map(input => input?.value || "").join("");
    setJoinedId(id);
  };

  const getIdLabel = () => {
    switch (idType) {
      case "sa": return "SA ID Number:";
      case "passport": return "Passport Number:";
      case "asylum": return "Asylum Number:";
      default: return "ID Number:";
    }
  };

  // useEffect(() => {
  //   setFormData(prev => ({
  //     ...prev,
  //     learnerDetails: {
  //       ...prev.learnerDetails,
  //       fullId: idType === 'passport' ? passportValue : joinedId
  //     }
  //   }));
  // }, [passportValue, joinedId, idType]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, photo: dataURLtoBlob(reader.result) }));
      };
      reader.readAsDataURL(file);
    }
  };

  const dataURLtoBlob = (dataURL) => {
    const [header, data] = dataURL.split(',');
    const mime = header.match(/:(.*?);/)[1];
    const byteString = atob(data);
    const array = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) array[i] = byteString.charCodeAt(i);
    return new Blob([array], { type: mime });
  };

  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, photo: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const user = auth.currentUser;

    if (!user) {
      Swal.fire("Not authenticated", "Please log in to continue.", "warning");
      return;
    }

    try {
      const userDocRef = doc(db, "users", user.uid);
      const userSnapshot = await getDoc(userDocRef);
      const userRole = userSnapshot.data()?.role;
      console.log("User Role:", userRole);

      const fullId = formData.learnerDetails.fullId;
      if (!fullId) {
        Swal.fire("Missing ID", "ID number is required.", "warning");
        return;
      }

      const learnersRef = collection(db, "students");
      const q = query(learnersRef, where("learnerDetails.fullId", "==", fullId));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        Swal.fire("Duplicate Entry", "A learner with this ID already exists.", "error");
        return;
      }

      let photoURL = "";
      if (formData.learnerDetails.photo) {
        const storageRef = ref(storage, `learner_photos/${uuidv4()}`);
        await uploadBytes(storageRef, formData.learnerDetails.photo);
        photoURL = await getDownloadURL(storageRef);
      }

      const currentYear = new Date().getFullYear();
      const regSnapshot = await getDocs(learnersRef);
      const newRegNumber = `${currentYear}-${(regSnapshot.size + 1).toString().padStart(5, "0")}`;

      // Create learner document WITHOUT financeInfo
      const learnerData = {
        learnerDetails: {
          ...formData.learnerDetails,
          photoURL,
          registrationNumber: newRegNumber,
        },
        schoolDetails: { ...formData.schoolDetails },
        medicalInfo: { ...formData.medicalInfo },
        parent1: { ...formData.parent1 },
        parent2: { ...formData.parent2 },
        emergencyContact: { ...formData.emergencyContact },
        accountResponsible: { ...formData.accountResponsible },
        submittedBy: user.uid,
        submittedAt: serverTimestamp()
      };

      const studentRef = doc(db, "students", newRegNumber);
      await setDoc(studentRef, learnerData);

      // Convert financeInfo fields into payments subcollection
      const financeFields = {
        registrationFee: "Registration Fee",
        schoolFees: "School Fees",
        uniform: "Uniform",
        stationery: "Stationery",
        textbooks: "Textbooks",
        transport: "Transport",
        aftercare: "Aftercare"
      };

      const paymentType = formData.financeInfo.paymentType || "N/A";

      for (const [key, label] of Object.entries(financeFields)) {
        const rawAmount = formData.financeInfo[key];
        if (rawAmount && rawAmount.trim() !== "") {
          const amount = parseFloat(rawAmount.replace(/[^0-9.]/g, ''));
          if (!isNaN(amount)) {
            await addDoc(collection(studentRef, "payments"), {
              amount,
              reason: label,
              paymentType,
              submittedBy: user.uid,
              submittedAt: serverTimestamp()
            });
          }
        }
      }

      const fullName = `${formData.learnerDetails.name} ${formData.learnerDetails.surname}`;
      await createNotification(fullName);

      Swal.fire({
        title: "Success!",
        text: "Learner Registered successfully!",
        icon: "success",
        confirmButtonText: "OK"
      }).then(() => {
        setFormData({
          learnerDetails: {
            surname: '',
            name: '',
            idType: 'sa',
            fullId: '',
            parentName: '',
            studentEmail: '',
            dateOfBirth: '',
            gender: '',
            grade: '',
            year: '',
            nationality: '',
            religion: '',
            race: '',
            homeLanguage: '',
            secondLanguage: '',
            photo: null
          },
          schoolDetails: {
            schoolName: '',
            schoolGrade: '',
            schoolAddress: '',
            schoolContact: '',
            challenges: ''
          },
          financeInfo: {
            registrationFee: 'R1200',
            schoolFees: '',
            uniform: '',
            stationery: '',
            textbooks: '',
            transport: '',
            aftercare: '',
            paymentType: ''
          },
          medicalInfo: {
            doctorName: '',
            doctorContact: '',
            chronicIllness: '',
            hasAllergies: '',
            allergyDetails: '',
            medicalAidName: '',
            medicalAidNumber: '',
            mainMemberName: ''
          },
          parent1: {
            title: '',
            surname: '',
            names: '',
            relationship: '',
            idType: '',
            fullId: '',
            homeAddress: '',
            workAddress: '',
            maritalStatus: '',
            occupation: '',
            homeWorkNumber: '',
            mobileNumber: '',
            email: '',
            preferredContact: ''
          },
          parent2: {
            title: '',
            surname: '',
            names: '',
            relationship: '',
            idType: '',
            fullId: '',
            homeAddress: '',
            workAddress: '',
            maritalStatus: '',
            occupation: '',
            homeWorkNumber: '',
            mobileNumber: '',
            email: '',
            preferredContact: ''
          },
          emergencyContact: {
            surname: '',
            names: '',
            relationship: '',
            mobileNumber: '',
            workNumber: ''
          },
          accountResponsible: {
            title: '',
            surname: '',
            names: '',
            relationship: '',
            idType: '',
            fullId: '',
            homeAddress: '',
            workAddress: '',
            maritalStatus: '',
            occupation: '',
            homeWorkNumber: '',
            mobileNumber: '',
            email: '',
            preferredContact: ''
          }
        });

        setPassportValue('');
        setJoinedId('');
        setIdType('sa');
        idRefs.current = [];
      });

    } catch (error) {
      console.error("Error Registering Learner:", error);
      Swal.fire("Error", "Submission failed. Check console for details.", "error");
    }
  };

  return (
    <>
      {/* Main container for Register heading and Requirements */}
      <div className="register-learner-container">
        <h2 className="form-subheading">Register a New Learner</h2>

        <div className="form-header">
          <img src={shermitexLogo} alt="Shermitex Logo" className="form-logo" />
          <div className="form-line-container">
            <div className="form-line">
              <span className="form-line-text">APPLICATION FORM</span>
            </div>
            <div className="form-line-subtext">Grade 000 - 12</div>
          </div>
        </div>

        <div className="requirements-section">
          <div className="requirements-line-container">
            <div className="requirements-header">
              <span className="requirements-title">REQUIREMENTS</span>
            </div>
          </div>

          <p className="requirements-paragraph">
            Before adding a new learner to the system, please make sure they have <strong>paid a non-refundable R1200.00 application fee</strong>, as it will automatically be captured into the system as paid and you will be responsible for it.
          </p>
          <p className="requirements-paragraph">
            And Before completing and submitting the Application form, please make sure you have at hand the following supporting documents:
          </p>
          <ul className="requirements-list">
            <li>Learner’s Birth Certificate or Identity Document/Passport</li>
            <li>Parent/Guardian's Identity Document/Passport</li>
            <li>Learner’s Transfer card or Transfer letter</li>
            <li>Learner’s Current School Report</li>
            <li>Study Permit (For Foreign Learners)</li>
            <li>Vaccination Card (Pre-School to Grade 6)</li>
            <li>Proof of Residence</li>
          </ul>

          <p className="requirements-bold">
            Person(s) Responsible for School fees, should provide us with the following documents:
          </p>
          <ul className="requirements-list">
            <li>Debit Order form (Monthly Payments)</li>
            <li>Recent Payslip or Proof of Income</li>
            <li>Three months Bank Statements (if Self-Employed provide Proof of Residence)</li>
          </ul>
        </div>
      </div>

      

      <form className="full-registration-form" onSubmit={handleSubmit}>
        {/* Section 1 - Learner's Details */}
        <div className="section-container">
            <div className="section-header">
              <span className="section-header-text">1. LEARNER'S DETAILS</span>
            </div>
            <div className="learner-details-form" style={{ display: "flex" }}>
              <div className="photo-container">
                <div className="photo-label">Learner's Photo</div>
                {formData.photo ? (
                  <img src={formData.photo} alt="Student" className="photo-preview" />
                ) : (
                  <FaUserCircle className="photo-icon" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload} // You already have this
                />
                {formData.photo && (
                  <button type="button" className="remove-photo-btn" onClick={handleRemovePhoto}>
                    Remove
                  </button>
                )}
              </div>

              {/* Learner Details */}
              <div className="learner-form-fields">
                {/* Row 1 */}
                <div className="form-row">
                  <div className="label-container">Learner's Surname:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.surname"
                    value={formData.learnerDetails.surname}
                    onChange={handleChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Learner's Name:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.name"
                    value={formData.learnerDetails.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* ID Type */}
                <div className="form-row">
                  <div className="label-container">ID Type:</div>
                  <select
                    className="medium-field"
                    name="learnerDetails.idType"
                    value={formData.learnerDetails.idType}
                    onChange={(e) => {
                      const value = e.target.value;
                      setIdType(value);
                      setPassportValue("");
                      setJoinedId("");
                      idRefs.current = [];
                      setFormData(prev => ({
                        ...prev,
                        learnerDetails: {
                          ...prev.learnerDetails,
                          idType: value,
                          fullId: ""
                        }
                      }));
                    }}
                    required
                  >
                    <option value="">Select</option>
                    <option value="sa">South African ID</option>
                    <option value="passport">Passport No</option>
                    <option value="asylum">Asylum No</option>
                  </select>
                </div>

                {/* Full ID Input */}
                {idType && (
                  <div className="form-row">
                    <div className="label-container">{getIdLabel()}</div>
                    {idType === "passport" ? (
                      <input
                        type="text"
                        className="long-field"
                        value={passportValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPassportValue(val);
                          setFormData(prev => ({
                            ...prev,
                            learnerDetails: {
                              ...prev.learnerDetails,
                              fullId: val
                            }
                          }));
                        }}
                        placeholder="Enter passport number"
                        required
                      />
                    ) : (
                      <div className="id-boxes">
                        {Array.from({ length: idType === "sa" ? 13 : 15 }).map((_, index) => (
                          <input
                            key={index}
                            type="text"
                            maxLength="1"
                            className="id-box-learner"
                            ref={(el) => (idRefs.current[index] = el)}
                            value={idRefs.current[index]?.value || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.length <= 1) {
                                idRefs.current[index].value = val;
                                const id = idRefs.current.map(input => input?.value || "").join("");
                                setJoinedId(id);
                                setFormData(prev => ({
                                  ...prev,
                                  learnerDetails: {
                                    ...prev.learnerDetails,
                                    fullId: id
                                  }
                                }));
                              }
                              if (val && index < (idType === "sa" ? 12 : 14)) {
                                idRefs.current[index + 1]?.focus();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Backspace" && !e.target.value && index > 0) {
                                idRefs.current[index - 1]?.focus();
                              }
                            }}
                            required
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <input
                  type="hidden"
                  name="learnerDetails.fullId"
                  value={formData.learnerDetails.fullId || ""}
                />

                {/* Parent Name & Email */}
                <div className="form-row">
                  <div className="label-container">Parent Name:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.parentName"
                    value={formData.learnerDetails.parentName}
                    onChange={handleChange}
                    required
                  />
                  <div className="label-container student-email-label">Learner's Email:</div>
                  <input
                    type="email"
                    className="medium-field student-email-input"
                    name="learnerDetails.studentEmail"
                    value={formData.learnerDetails.studentEmail}
                    onChange={handleChange}
                    placeholder="optional"
                  />
                </div>

                {/* Date of Birth & Gender */}
                <div className="form-row">
                  <div className="label-container">Date of Birth:</div>
                  <input
                    type="date"
                    className="short-field"
                    name="learnerDetails.dateOfBirth"
                    value={formData.learnerDetails.dateOfBirth}
                    onChange={handleChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Gender:</div>
                  <div className="radio-group">
                    <label>
                      <input
                        type="radio"
                        name="learnerDetails.gender"
                        value="male"
                        checked={formData.learnerDetails.gender === "male"}
                        onChange={handleChange}
                        required
                      /> Male
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="learnerDetails.gender"
                        value="female"
                        checked={formData.learnerDetails.gender === "female"}
                        onChange={handleChange}
                        required
                      /> Female
                    </label>
                  </div>
                </div>

                {/* Grade & Year */}
                <div className="form-row">
                  <div className="label-container">Grade Applied For:</div>
                  <select
                    className="medium-field"
                    name="learnerDetails.grade"
                    value={formData.learnerDetails.grade}
                    onChange={handleChange}
                    required
                  >
                    <option value="Grade R">Grade R</option>
                    {[...Array(12)].map((_, i) => (
                      <option key={i + 1} value={`Grade ${i + 1}`}>Grade {i + 1}</option>
                    ))}
                  </select>

                  <div className="label-container" style={{ marginLeft: "40px" }}>Year Applied For:</div>
                  <select
                    className="medium-field"
                    name="learnerDetails.year"
                    value={formData.learnerDetails.year}
                    onChange={handleChange}
                    required
                  >
                    {Array.from({ length: 10 }, (_, i) => {
                      const year = new Date().getFullYear() + i;
                      return <option key={year} value={year}>{year}</option>;
                    })}
                  </select>
                </div>

                {/* Nationality & Religion */}
                <div className="form-row">
                  <div className="label-container">Nationality:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.nationality"
                    value={formData.learnerDetails.nationality}
                    onChange={handleChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Religion:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.religion"
                    value={formData.learnerDetails.religion}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Race */}
                <div className="form-row">
                  <div className="label-container">Learner's Race:</div>
                  <div className="radio-group race-options">
                    {["Asian", "African", "Coloured", "White"].map((race) => (
                      <label key={race}>
                        <input
                          type="radio"
                          name="learnerDetails.race"
                          value={race.toLowerCase()}
                          checked={formData.learnerDetails.race === race.toLowerCase()}
                          onChange={handleChange}
                          required
                        /> {race}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Languages */}
                <div className="form-row">
                  <div className="label-container">Home Language:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.homeLanguage"
                    value={formData.learnerDetails.homeLanguage}
                    onChange={handleChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>2nd Language:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.secondLanguage"
                    value={formData.learnerDetails.secondLanguage}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* section 2 PAYMENTS */}
          <div className="section-container">
            <div className="section-header">2. PAYMENTS</div>
            <div className="payments-form">

              <div className="form-row">
                <div className="label-container">Registration Fee (Automatic):</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.registrationFee"
                  value={formData.financeInfo?.registrationFee || ""}
                  placeholder="R1200"
                  disabled
                />

                <div className="label-container" style={{ marginLeft: "40px" }}>School Fees:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.schoolFees"
                  value={formData.financeInfo?.schoolFees || ""}
                  placeholder="Field Disabled - Refer to finance page"
                  disabled
                />
              </div>

              <div className="form-row">
                <div className="label-container">Uniform:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.uniform"
                  placeholder="Enter amount"
                  value={formData.financeInfo?.uniform || ""}
                  onChange={handleChange}
                  disabled={isPaymentDisabled}
                />
                <div className="label-container" style={{ marginLeft: "40px" }}>Stationery:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.stationery"
                  placeholder="Enter amount"
                  value={formData.financeInfo?.stationery || ""}
                  onChange={handleChange}
                  disabled={isPaymentDisabled}
                />
              </div>

              <div className="form-row">
                <div className="label-container">Textbooks:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.textbooks"
                  placeholder="Enter amount"
                  value={formData.financeInfo?.textbooks || ""}
                  onChange={handleChange}
                  disabled={isPaymentDisabled}
                />
                <div className="label-container" style={{ marginLeft: "40px" }}>Transport:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="financeInfo.transport"
                  placeholder="Enter amount"
                  value={formData.financeInfo?.transport || ""}
                  onChange={handleChange}
                  disabled={isPaymentDisabled}
                />
              </div>

              <div className="form-row">
                <div className="label-container">Aftercare:</div>
                <input
                  type="text"
                  className="payment-type-input"
                  name="financeInfo.aftercare"
                  placeholder="Enter amount"
                  value={formData.financeInfo?.aftercare || ""}
                  onChange={handleChange}
                  disabled={isPaymentDisabled}
                />
                <div className="label-container" style={{ marginLeft: "40px" }}>
                  Payment Type:
                </div>
                <select
                  className="payment-type-select"
                  name="financeInfo.paymentType"
                  value={formData.financeInfo?.paymentType || ""}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Select Payment Type --</option>
                  <option value="cash">Cash</option>
                  <option value="atm">ATM Deposit</option>
                  <option value="card">Card Payment at Office</option>
                  <option value="online">Online Payment</option>
                  <option value="not-paid">Not Yet Paid</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3 - Current School Details */}
          <div className="section-container">
            <div className="section-header">
              <span className="section-header-text">3. LEARNER’S CURRENT SCHOOL DETAILS</span>
            </div>
            <div className="learner-details-form">

              {/* Row 1: Name of School + Grade */}
              <div className="form-row">
                <label htmlFor="schoolName">Name of School:</label>
                <input
                  type="text"
                  id="schoolName"
                  name="schoolDetails.schoolName"
                  required
                  className="slightly-long-field"
                  value={formData.schoolDetails?.schoolName || ""}
                  onChange={handleChange}
                />

                <label htmlFor="schoolGrade" className="inline-label">Grade:</label>
                <input
                  type="text"
                  id="schoolGrade"
                  name="schoolDetails.schoolGrade"
                  required
                  className="short-field"
                  value={formData.schoolDetails?.schoolGrade || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Row 2: School Address */}
              <div className="form-row">
                <label htmlFor="schoolAddress">Address of the School:</label>
                <input
                  type="text"
                  id="schoolAddress"
                  name="schoolDetails.schoolAddress"
                  required
                  className="long-field"
                  value={formData.schoolDetails?.schoolAddress || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Row 3: Contact Number */}
              <div className="form-row">
                <label htmlFor="schoolContact">Contact Number:</label>
                <input
                  type="text"
                  id="schoolContact"
                  name="schoolDetails.schoolContact"
                  required
                  className="medium-field"
                  value={formData.schoolDetails?.schoolContact || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Row 4: Challenges Textarea */}
              <div className="form-row column">
                <textarea
                  id="challenges"
                  name="schoolDetails.challenges"
                  className="textarea-field"
                  placeholder="Has the child experienced challenges / disciplinary problems at current school?
                            If yes the parent / learner should explain! 
                            Please note that this Field is optional, it can be left blank"
                  value={formData.schoolDetails?.challenges || ""}
                  onChange={handleChange}
                />
              </div>

            </div>
          </div>

          {/* Section 4 - Medical Information */}
          <div className="section-container">
            <div className="section-header">
              <span className="section-header-text">4. LEARNER’S MEDICAL INFORMATION</span>
            </div>
            <div className="learner-details-form">

              {/* Doctor Name + Contact */}
              <div className="form-row">
                <label>Family Doctor Name:</label>
                <input
                  type="text"
                  name="medicalInfo.doctorName"
                  className="medium-field"
                  value={formData.medicalInfo?.doctorName || ""}
                  onChange={handleChange}
                />
                <label className="inline-label">Contact No.:</label>
                <input
                  type="text"
                  name="medicalInfo.doctorContact"
                  className="medium-field"
                  value={formData.medicalInfo?.doctorContact || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Chronic Illnesses */}
              <div className="form-row">
                <label>Does the learner suffer from chronic illnesses?</label>
                <div className="radio-group">
                  <label>
                    <input
                      type="radio"
                      name="medicalInfo.chronicIllness"
                      value="yes"
                      checked={formData.medicalInfo?.chronicIllness === "yes"}
                      onChange={handleChange}
                    /> Yes
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="medicalInfo.chronicIllness"
                      value="no"
                      checked={formData.medicalInfo?.chronicIllness === "no"}
                      onChange={handleChange}
                    /> No
                  </label>
                </div>
              </div>

              {/* Allergies */}
              <div className="form-row">
                <label>Does the learner suffer from any allergies?</label>
                <div className="radio-group">
                  <label>
                    <input
                      type="radio"
                      name="medicalInfo.hasAllergies"
                      value="yes"
                      checked={formData.medicalInfo?.hasAllergies === "yes"}
                      onChange={handleChange}
                    /> Yes
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="medicalInfo.hasAllergies"
                      value="no"
                      checked={formData.medicalInfo?.hasAllergies === "no"}
                      onChange={handleChange}
                    /> No
                  </label>
                </div>
              </div>

              {/* Allergy Details */}
              <div className="form-row">
                <label>If Yes, provide details:</label>
                <input
                  type="text"
                  name="medicalInfo.allergyDetails"
                  className="long-field"
                  value={formData.medicalInfo?.allergyDetails || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Medical Aid Name + Number */}
              <div className="form-row">
                <label>Name of Medical Aid:</label>
                <input
                  type="text"
                  name="medicalInfo.medicalAidName"
                  className="medium-field"
                  value={formData.medicalInfo?.medicalAidName || ""}
                  onChange={handleChange}
                />
                <label className="inline-label">Medical Aid Number:</label>
                <input
                  type="text"
                  name="medicalInfo.medicalAidNumber"
                  className="medium-field"
                  value={formData.medicalInfo?.medicalAidNumber || ""}
                  onChange={handleChange}
                />
              </div>

              {/* Main Member Name */}
              <div className="form-row">
                <label>Name of Main Member:</label>
                <input
                  type="text"
                  name="medicalInfo.mainMemberName"
                  className="long-field"
                  value={formData.medicalInfo?.mainMemberName || ""}
                  onChange={handleChange}
                />
              </div>

            </div>
          </div>

          {/* Section 5 - Family Details */}
          <div className="section-container">
            <div className="section-header">
              <span className="section-header-text">5. FAMILY DETAILS (Parents/Guardians)</span>
            </div>

            {/* Parent 1 */}
            <p className="parent-subheading"><strong>Parent 1 / Guardian</strong></p>
            <div className="family-details-form">
              {/* Title Dropdown */}
              <div className="form-row">
                <label>Title</label>
                <select
                  className="short-field"
                  name="parent1.title"
                  value={formData.parent1.title}
                  onChange={handleChange}
                >
                  <option value="">Select</option>
                  <option value="mr">Mr</option>
                  <option value="ms">Ms</option>
                  <option value="mrs">Mrs</option>
                  <option value="dr">Dr</option>
                  <option value="prof">Prof</option>
                </select>
              </div>

              {/* Surname and Names */}
              <div className="form-row">
                <div className="label-container">Surname:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.surname"
                  value={formData.parent1.surname}
                  onChange={handleChange}
                  required
                />
                <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.names"
                  value={formData.parent1.names}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Relationship to Learner */}
              <div className="form-row">
                <label>Relationship to Learner</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.relationship"
                  value={formData.parent1.relationship}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* ID Type */}
              <div className="form-row">
                <label>ID Type</label>
                <select
                  className="medium-field"
                  name="parent1.idType"
                  value={formData.parent1.idType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select</option>
                  <option value="sa">South African ID</option>
                  <option value="passport">Passport No</option>
                  <option value="asylum">Asylum No</option>
                </select>
              </div>

              {/* ID Number */}
              <div className="form-row">
                <label>ID/Passport/Asylum No</label>
                <input
                  type="text"
                  className="long-field"
                  name="parent1.fullId"
                  value={formData.parent1.fullId}
                  onChange={handleChange}
                  placeholder="Enter ID/Passport/Asylum number"
                />
              </div>

              {/* Home + Work Address */}
              <div className="form-row">
                <label>Home Address</label>
                <textarea
                  className="text-area"
                  rows="3"
                  name="parent1.homeAddress"
                  value={formData.parent1.homeAddress}
                  onChange={handleChange}
                />
                <label className="inline-label">Work Address</label>
                <textarea
                  className="text-area"
                  rows="3"
                  name="parent1.workAddress"
                  value={formData.parent1.workAddress}
                  onChange={handleChange}
                />
              </div>

              {/* Marital Status + Occupation */}
              <div className="form-row">
                <label>Marital Status</label>
                <select
                  className="medium-field"
                  name="parent1.maritalStatus"
                  value={formData.parent1.maritalStatus}
                  onChange={handleChange}
                >
                  <option value="">Select</option>
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                  <option value="divorced">Divorced</option>
                  <option value="widowed">Widowed</option>
                  <option value="separated">Separated</option>
                </select>
                <label className="inline-label">Occupation</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.occupation"
                  value={formData.parent1.occupation}
                  onChange={handleChange}
                />
              </div>

              {/* Home/Work + Mobile Number */}
              <div className="form-row">
                <label>Home/Work No.</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.homeWorkNumber"
                  value={formData.parent1.homeWorkNumber}
                  onChange={handleChange}
                />
                <label className="inline-label">Mobile Number</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.mobileNumber"
                  value={formData.parent1.mobileNumber}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Email */}
              <div className="form-row">
                <label>Email Address</label>
                <input
                  type="email"
                  className="long-field"
                  name="parent1.email"
                  value={formData.parent1.email}
                  onChange={handleChange}
                />
              </div>

              {/* Preferred Contact */}
              <div className="form-row">
                <label>Preferred Method of Contact</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent1.preferredContact"
                  value={formData.parent1.preferredContact}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Parent 2 */}
            <p className="parent-subheading"><strong>Parent 2 / Guardian - Optional</strong></p>
            <div className="family-details-form">
              {/* Title Dropdown */}
              <div className="form-row">
                <label>Title</label>
                <select
                  className="short-field"
                  name="parent2.title"
                  value={formData.parent2.title}
                  onChange={handleChange}
                >
                  <option value="">Select</option>
                  <option value="mr">Mr</option>
                  <option value="ms">Ms</option>
                  <option value="mrs">Mrs</option>
                  <option value="dr">Dr</option>
                  <option value="prof">Prof</option>
                </select>
              </div>

              {/* Surname and Names */}
              <div className="form-row">
                <div className="label-container">Surname:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.surname"
                  value={formData.parent2.surname}
                  onChange={handleChange}
                />
                <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.names"
                  value={formData.parent2.names}
                  onChange={handleChange}
                />
              </div>

              {/* Relationship */}
              <div className="form-row">
                <label>Relationship to Learner</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.relationship"
                  value={formData.parent2.relationship}
                  onChange={handleChange}
                />
              </div>

              {/* ID Type */}
              <div className="form-row">
                <label>ID Type</label>
                <select
                  className="medium-field"
                  name="parent2.idType"
                  value={formData.parent2.idType}
                  onChange={handleChange}
                >
                  <option value="">Select</option>
                  <option value="sa">South African ID</option>
                  <option value="passport">Passport No</option>
                  <option value="asylum">Asylum No</option>
                </select>
              </div>

              {/* ID Number */}
              <div className="form-row">
                <label>ID/Passport/Asylum No</label>
                <input
                  type="text"
                  className="long-field"
                  name="parent2.fullId"
                  value={formData.parent2.fullId}
                  onChange={handleChange}
                  placeholder="Enter ID/Passport/Asylum number"
                />
              </div>

              {/* Home + Work Address */}
              <div className="form-row">
                <label>Home Address</label>
                <textarea
                  className="text-area"
                  rows="3"
                  name="parent2.homeAddress"
                  value={formData.parent2.homeAddress}
                  onChange={handleChange}
                />
                <label className="inline-label">Work Address</label>
                <textarea
                  className="text-area"
                  rows="3"
                  name="parent2.workAddress"
                  value={formData.parent2.workAddress}
                  onChange={handleChange}
                />
              </div>

              {/* Marital Status + Occupation */}
              <div className="form-row">
                <label>Marital Status</label>
                <select
                  className="medium-field"
                  name="parent2.maritalStatus"
                  value={formData.parent2.maritalStatus}
                  onChange={handleChange}
                >
                  <option value="">Select</option>
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                  <option value="divorced">Divorced</option>
                  <option value="widowed">Widowed</option>
                  <option value="separated">Separated</option>
                </select>
                <label className="inline-label">Occupation</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.occupation"
                  value={formData.parent2.occupation}
                  onChange={handleChange}
                />
              </div>

              {/* Phone Numbers */}
              <div className="form-row">
                <label>Home/Work No.</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.homeWorkNumber"
                  value={formData.parent2.homeWorkNumber}
                  onChange={handleChange}
                />
                <label className="inline-label">Mobile Number</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.mobileNumber"
                  value={formData.parent2.mobileNumber}
                  onChange={handleChange}
                />
              </div>

              {/* Email */}
              <div className="form-row">
                <label>Email Address</label>
                <input
                  type="email"
                  className="long-field"
                  name="parent2.email"
                  value={formData.parent2.email}
                  onChange={handleChange}
                />
              </div>

              {/* Preferred Contact */}
              <div className="form-row">
                <label>Preferred Method of Contact</label>
                <input
                  type="text"
                  className="medium-field"
                  name="parent2.preferredContact"
                  value={formData.parent2.preferredContact}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

        {/* Section 6 - Emergency Contact */}
        <div className="section-container">
          <div className="section-header">6. EMERGENCY CONTACT (other than parents)</div>
          <div className="emergency-contact-form">
            
            <div className="form-row">
              <label>Surname</label>
              <input
                type="text"
                className="medium-field"
                name="emergencyContact.surname"
                value={formData.emergencyContact.surname}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <label>Names</label>
              <input
                type="text"
                className="medium-field"
                name="emergencyContact.names"
                value={formData.emergencyContact.names}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <label>Relationship to Learner</label>
              <input
                type="text"
                className="medium-field"
                name="emergencyContact.relationship"
                value={formData.emergencyContact.relationship}
                onChange={handleChange}
                required
              />
              <label className="inline-label">Mobile Number</label>
              <input
                type="text"
                className="medium-field"
                name="emergencyContact.mobileNumber"
                value={formData.emergencyContact.mobileNumber}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <label>Work Number</label>
              <input
                type="text"
                className="medium-field"
                name="emergencyContact.workNumber"
                value={formData.emergencyContact.workNumber}
                onChange={handleChange}
              />
            </div>

          </div>
        </div>

        {/* Section 7 - Person Responsible for Account */}
        <div className="section-container">
          <div className="section-header">
            <span className="section-header-text">7. PERSON RESPONSIBLE FOR ACCOUNT</span>
          </div>
          <div className="family-details-form">
            
            {/* Title Dropdown */}
            <div className="form-row">
              <label>Title</label>
              <select
                className="short-field"
                name="accountResponsible.title"
                value={formData.accountResponsible.title}
                onChange={handleChange}
              >
                <option value="">Select</option>
                <option value="mr">Mr</option>
                <option value="ms">Ms</option>
                <option value="mrs">Mrs</option>
                <option value="dr">Dr</option>
                <option value="prof">Prof</option>
              </select>
            </div>

            {/* Surname and Names */}
            <div className="form-row">
              <div className="label-container">Surname:</div>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.surname"
                value={formData.accountResponsible.surname}
                onChange={handleChange}
              />
              <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.names"
                value={formData.accountResponsible.names}
                onChange={handleChange}
              />
            </div>

            {/* Relationship to Learner */}
            <div className="form-row">
              <label>Relationship to Learner</label>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.relationship"
                value={formData.accountResponsible.relationship}
                onChange={handleChange}
              />
            </div>

            {/* ID/Passport No */}
            <div className="form-row">
              <label>ID Type</label>
              <select
                  className="medium-field"
                  name="accountResponsible.idType"
                  value={formData.accountResponsible.idType}
                  onChange={handleChange}
                  required
                >
                <option value="">Select</option>
                <option value="sa">South African ID</option>
                <option value="passport">Passport No</option>
                <option value="asylum">Asylum No</option>
              </select>
            </div>

            {/* ID Number */}
            <div className="form-row">
              <label>ID/Passport/Asylum No</label>
              <input
                type="text"
                className="long-field"
                name="accountResponsible.fullId"
                value={formData.accountResponsible.fullId}
                onChange={handleChange}
                placeholder="Enter ID/Passport/Asylum number"
              />
            </div>

            {/* Home Address + Work Address */}
            <div className="form-row">
              <label>Home Address</label>
              <textarea
                className="text-area"
                rows="3"
                name="accountResponsible.homeAddress"
                value={formData.accountResponsible.homeAddress}
                onChange={handleChange}
              />
              <label className="inline-label">Work Address</label>
              <textarea
                className="text-area"
                rows="3"
                name="accountResponsible.workAddress"
                value={formData.accountResponsible.workAddress}
                onChange={handleChange}
              />
            </div>

            {/* Marital Status Dropdown */}
            <div className="form-row">
              <label>Marital Status</label>
              <select
                className="medium-field"
                name="accountResponsible.maritalStatus"
                value={formData.accountResponsible.maritalStatus}
                onChange={handleChange}
              >
                <option value="">Select</option>
                <option value="single">Single</option>
                <option value="married">Married</option>
                <option value="divorced">Divorced</option>
                <option value="widowed">Widowed</option>
                <option value="separated">Separated</option>
              </select>
              <label className="inline-label">Occupation</label>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.occupation"
                value={formData.accountResponsible.occupation}
                onChange={handleChange}
              />
            </div>

            {/* Home/Work No. + Mobile Number */}
            <div className="form-row">
              <label>Home/Work No.</label>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.homeWorkNumber"
                value={formData.accountResponsible.homeWorkNumber}
                onChange={handleChange}
              />
              <label className="inline-label">Mobile Number</label>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.mobileNumber"
                value={formData.accountResponsible.mobileNumber}
                onChange={handleChange}
              />
            </div>

            {/* Email Address */}
            <div className="form-row">
              <label>Email Address</label>
              <input
                type="email"
                className="long-field"
                name="accountResponsible.email"
                value={formData.accountResponsible.email}
                onChange={handleChange}
              />
            </div>

            {/* Preferred Method of Contact */}
            <div className="form-row">
              <label>Preferred Method of Contact</label>
              <input
                type="text"
                className="medium-field"
                name="accountResponsible.preferredContact"
                value={formData.accountResponsible.preferredContact}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Submit Button (moved inside the main form) */}
        <div className="submit-container">
          <div className="submit-button-container">
            <button type="submit" className="submit-button">Submit Data</button>
          </div>
        </div>
      </form>  
    </>
  );
};

export default RegisterLearner;
