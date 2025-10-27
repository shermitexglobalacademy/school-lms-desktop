import React, { useEffect, useState } from 'react';
import '../dashboardCSS/EditDetails.css';
import { FaUserCircle } from 'react-icons/fa';
import { getFirestore, collection, getDocs, query, where, doc, updateDoc } from 'firebase/firestore';
import Swal from 'sweetalert2';
import { getAuth } from 'firebase/auth';
import { getDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const db = getFirestore();

const EditDetails = () => {
  // Learners data & loading state
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search and filters
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // create notifications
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

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const learnersPerPage = 10;

  // Selected learner for editing & form data
  const [selectedLearner, setSelectedLearner] = useState(null);
  const [formData, setFormData] = useState(null);

  // Fetch learners on mount
  useEffect(() => {
    const fetchLearners = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'students'));
        const learnersList = [];

        for (const docSnap of snapshot.docs) {
          const data = docSnap.data();
          let registrationYear = '';
          let registrationDate = 'N/A';

          try {
            const paymentsRef = collection(db, 'students', docSnap.id, 'payments');
            const q = query(paymentsRef, where('reason', '==', 'Registration Fee'));
            const paymentsSnap = await getDocs(q);

            if (!paymentsSnap.empty) {
              const regPayment = paymentsSnap.docs[0].data();
              const timestamp = regPayment.submittedAt;
              if (timestamp?.toDate) {
                const dateObj = timestamp.toDate();
                registrationYear = dateObj.getFullYear().toString();
                registrationDate = dateObj.toISOString().split('T')[0];
              }
            }
          } catch (innerError) {
            console.error(`Error fetching payment for ${docSnap.id}:`, innerError);
          }

          // ✅ Push entire grouped structure (excluding financeInfo)
          learnersList.push({
            id: docSnap.id,
            learnerDetails: data.learnerDetails || {},
            schoolDetails: data.schoolDetails || {},
            medicalInfo: data.medicalInfo || {},
            parent1: data.parent1 || {},
            parent2: data.parent2 || {},
            emergencyContact: data.emergencyContact || {},
            accountResponsible: data.accountResponsible || {},
            // ✅ Optional: skip financeInfo if not needed
            registrationYear,
            registrationDate,
            photo: data.photo || null,
          });
        }

        setLearners(learnersList);
      } catch (error) {
        console.error('Error fetching learners:', error);
        Swal.fire('Error', 'Failed to load learners.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchLearners();
  }, []);


  // Filter learners based on search and filters
  const filteredLearners = learners.filter(({ learnerDetails, registrationYear }) => {
    const search = searchTerm.toLowerCase();
    const fullName = `${learnerDetails?.name || ''} ${learnerDetails?.surname || ''}`.toLowerCase();
    const regNum = learnerDetails?.registrationNumber?.toLowerCase() || '';
    const gender = (learnerDetails?.gender || '').toLowerCase();
    const grade = (learnerDetails?.grade || '').toLowerCase();

    if (activeSearch) return fullName === activeSearch.toLowerCase();

    const matchesSearch = fullName.includes(search) || regNum.includes(search);
    const matchesGrade = gradeFilter ? grade === gradeFilter.toLowerCase() : true;
    const matchesYear = yearFilter ? registrationYear === yearFilter : true;
    const matchesGender = genderFilter ? gender === genderFilter.toLowerCase() : true;

    return matchesSearch && matchesGrade && matchesYear && matchesGender;
  });

  // Pagination indexes
  const indexOfLast = currentPage * learnersPerPage;
  const indexOfFirst = indexOfLast - learnersPerPage;
  const currentLearners = filteredLearners.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(1, Math.ceil(filteredLearners.length / learnersPerPage));

  // Pagination controls
  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) setCurrentPage(currentPage - 1);
    if (direction === 'next' && currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Grades options (start from Grade R)
  const gradeOptions = ['Grade R', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];

  // Unique years from learners for filter dropdown
  const uniqueYears = [...new Set(learners.map((l) => l.registrationYear).filter(Boolean))];

  // Start editing selected learner
  const handleEditClick = (learner) => {
    setSelectedLearner(learner);

    setFormData({
      learnerDetails: learner.learnerDetails || {},
      schoolDetails: learner.schoolDetails || {},
      medicalInfo: learner.medicalInfo || {},
      parent1: learner.parent1 || {},
      parent2: learner.parent2 || {},
      emergencyContact: learner.emergencyContact || {},
      accountResponsible: learner.accountResponsible || {},
      // Skip financeInfo in edit mode intentionally
    });
  };

  // Cancel editing
  const handleBack = () => {
    setSelectedLearner(null);
    setFormData(null);
  };

  // Capitalize each word (e.g., "john doe" → "John Doe")
  const capitalizeWords = (text) =>
    text.replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

  const formatPhoneNumber = (value) => {
    // Remove spaces/dashes, keep digits only
    const digits = value.replace(/\D/g, '');
    if (digits.startsWith('0')) {
      return '+27' + digits.slice(1);
    }
    return value;
  };

  // Handle edit change
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    const lowerName = name.toLowerCase();
    const isEmailField = lowerName.includes('email');
    const isPhoneField =
      lowerName.includes('number') ||
      lowerName.includes('contact') ||
      lowerName.includes('mobile') ||
      lowerName.includes('home/work') ||
      lowerName.includes('work');

    let updatedValue = value;

    if (!isEmailField && typeof value === 'string') {
      updatedValue = capitalizeWords(value);
    }

    // Apply phone formatting if needed
    if (isPhoneField && typeof value === 'string') {
      updatedValue = formatPhoneNumber(value);
    }

    const path = name.split('.');
    if (path.length === 2) {
      const [group, field] = path;
      setFormData((prevData) => ({
        ...prevData,
        [group]: {
          ...prevData[group],
          [field]: updatedValue,
        },
      }));
    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: updatedValue,
      }));
    }
  };

  // Handle photo upload and preview
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // Remove photo from form data
  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, photo: null }));
  };

  // Submit updated learner data
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedLearner || !formData) return;

    try {
      const studentRef = doc(db, 'students', selectedLearner.id);
      await updateDoc(studentRef, {
        learnerDetails: formData.learnerDetails || {},
        schoolDetails: formData.schoolDetails || {},
        medicalInfo: formData.medicalInfo || {},
        parent1: formData.parent1 || {},
        parent2: formData.parent2 || {},
        emergencyContact: formData.emergencyContact || {},
        accountResponsible: formData.accountResponsible || {},
        photo: formData.photo || null,
      });

      // ✅ Update local state
      setLearners((prevLearners) =>
        prevLearners.map((l) =>
          l.id === selectedLearner.id
            ? {
                ...l,
                learnerDetails: formData.learnerDetails,
                schoolDetails: formData.schoolDetails,
                medicalInfo: formData.medicalInfo,
                parent1: formData.parent1,
                parent2: formData.parent2,
                emergencyContact: formData.emergencyContact,
                accountResponsible: formData.accountResponsible,
                photo: formData.photo || null,
              }
            : l
        )
      );

      // ✅ Send notification
      const fullName = `${formData?.learnerDetails?.name || 'Unnamed'} ${formData?.learnerDetails?.surname || ''}`;
      await createNotification(fullName.trim(), 'updated learner info');

      Swal.fire('Success', 'Learner updated successfully', 'success');
      handleBack();
    } catch (error) {
      console.error('Update failed:', error);
      Swal.fire('Error', 'Failed to update learner.', 'error');
    }
  };

  if (loading) {
    return <p>Loading learners...</p>;
  }

  // Render edit form if learner selected
  if (selectedLearner && formData) {
    return (
      <>
        <button onClick={handleBack} className="back-btn" style={{ marginBottom: "15px" }}>
          ← Back to List
        </button>

        <div className="section-container">
          <div className="section-header">
            <span className="section-header-text">
              Editing - ( {formData.learnerDetails?.name} {formData.learnerDetails?.surname}'s ) Details
            </span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="learner-details-form" style={{ display: "flex" }}>
              {/* PHOTO SECTION */}
              <div className="photo-container">
                <div className="photo-label">Learner's Photo</div>
                {formData.photo ? (
                  <img src={formData.photo} alt="Student" className="photo-preview" />
                ) : (
                  <FaUserCircle className="photo-icon" />
                )}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} />
                {formData.photo && (
                  <button
                    type="button"
                    className="remove-photo-btn"
                    onClick={handleRemovePhoto}
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* FIELDS SECTION */}
              <div className="learner-form-fields">
                {/* Surname & Name */}
                <div className="form-row">
                  <div className="label-container">Learner's Surname:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.surname"
                    value={formData.learnerDetails?.surname || ''}
                    onChange={handleEditChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Learner's Name:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.name"
                    value={formData.learnerDetails?.name || ''}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                {/* ID Type */}
                <div className="form-row">
                  <div className="label-container">ID Type:</div>
                  <select
                    className="medium-field"
                    name="learnerDetails.idType"
                    value={formData.learnerDetails?.idType || ''}
                    onChange={handleEditChange}
                    required
                  >
                    <option value="">Select</option>
                    <option value="sa">South African ID</option>
                    <option value="passport">Passport No</option>
                    <option value="asylum">Asylum No</option>
                  </select>
                </div>

                {/* Full ID */}
                <div className="form-row">
                  <div className="label-container">Full ID / Passport / Asylum No:</div>
                  <input
                    type="text"
                    className="long-field"
                    name="learnerDetails.fullId"
                    value={formData.learnerDetails?.fullId || ''}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                {/* Parent Name & Email */}
                <div className="form-row">
                  <div className="label-container">Parent Name:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.parentName"
                    value={formData.learnerDetails?.parentName || ''}
                    onChange={handleEditChange}
                    required
                  />
                  <div className="label-container student-email-label">Learner's Email:</div>
                  <input
                    type="email"
                    className="medium-field student-email-input"
                    name="learnerDetails.studentEmail"
                    value={formData.learnerDetails?.studentEmail || ''}
                    onChange={handleEditChange}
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
                    value={formData.learnerDetails?.dateOfBirth || ''}
                    onChange={handleEditChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Gender:</div>
                  <div className="radio-group">
                    <label>
                      <input
                        type="radio"
                        name="learnerDetails.gender"
                        value="male"
                        checked={formData.learnerDetails?.gender === 'male'}
                        onChange={handleEditChange}
                        required
                      /> Male
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="learnerDetails.gender"
                        value="female"
                        checked={formData.learnerDetails?.gender === 'female'}
                        onChange={handleEditChange}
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
                    value={formData.learnerDetails?.grade || ''}
                    onChange={handleEditChange}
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
                    value={formData.learnerDetails?.year || ''}
                    onChange={handleEditChange}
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
                    value={formData.learnerDetails?.nationality || ''}
                    onChange={handleEditChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>Religion:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.religion"
                    value={formData.learnerDetails?.religion || ''}
                    onChange={handleEditChange}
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
                          checked={formData.learnerDetails?.race === race.toLowerCase()}
                          onChange={handleEditChange}
                          required
                        />
                        {race}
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
                    value={formData.learnerDetails?.homeLanguage || ''}
                    onChange={handleEditChange}
                    required
                  />
                  <div className="label-container" style={{ marginLeft: "40px" }}>2nd Language:</div>
                  <input
                    type="text"
                    className="medium-field"
                    name="learnerDetails.secondLanguage"
                    value={formData.learnerDetails?.secondLanguage || ''}
                    onChange={handleEditChange}
                  />
                </div>

                {/* CURRENT SCHOOL DETAILS SECTION */}
                <div className="section-container">
                  <div className="section-header">
                    <span className="section-header-text">2. LEARNER’S CURRENT SCHOOL DETAILS</span>
                  </div>

                  <div className="learner-details-form">
                    {/* Row 1: Name of School + Grade */}
                    <div className="form-row">
                      <div className="label-container">Name of School:</div>
                      <input
                        type="text"
                        className="slightly-long-field"
                        name="schoolDetails.schoolName"
                        value={formData.schoolDetails.schoolName || ""}
                        onChange={handleEditChange}
                        required
                      />

                      <div className="label-container" style={{ marginLeft: "40px" }}>Grade:</div>
                      <input
                        type="text"
                        className="short-field"
                        name="schoolDetails.schoolGrade"
                        value={formData.schoolDetails.schoolGrade || ""}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    {/* Row 2: School Address */}
                    <div className="form-row">
                      <div className="label-container">Address of the School:</div>
                      <input
                        type="text"
                        className="long-field"
                        name="schoolDetails.schoolAddress"
                        value={formData.schoolDetails.schoolAddress || ""}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    {/* Row 3: Contact Number */}
                    <div className="form-row">
                      <div className="label-container">Contact Number:</div>
                      <input
                        type="text"
                        className="medium-field"
                        name="schoolDetails.schoolContact"
                        value={formData.schoolDetails.schoolContact || ""}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    {/* Row 4: Challenges Textarea */}
                    <div className="form-row column">
                      <textarea
                        className="textarea-field"
                        name="schoolDetails.challenges"
                        placeholder="Has the child experienced challenges / disciplinary problems at current school?
                                  If yes, the parent / learner should explain.
                                  This field is optional and can be left blank."
                        value={formData.schoolDetails.challenges || ""}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>
                </div>

                <div className="section-container">
                  <div className="section-header">
                    <span className="section-header-text">3. LEARNER’S MEDICAL INFORMATION</span>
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
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Contact No.:</label>
                      <input
                        type="text"
                        name="medicalInfo.doctorContact"
                        className="medium-field"
                        value={formData.medicalInfo?.doctorContact || ""}
                        onChange={handleEditChange}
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
                            onChange={handleEditChange}
                          /> Yes
                        </label>
                        <label>
                          <input
                            type="radio"
                            name="medicalInfo.chronicIllness"
                            value="no"
                            checked={formData.medicalInfo?.chronicIllness === "no"}
                            onChange={handleEditChange}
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
                            onChange={handleEditChange}
                          /> Yes
                        </label>
                        <label>
                          <input
                            type="radio"
                            name="medicalInfo.hasAllergies"
                            value="no"
                            checked={formData.medicalInfo?.hasAllergies === "no"}
                            onChange={handleEditChange}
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
                        onChange={handleEditChange}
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
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Medical Aid Number:</label>
                      <input
                        type="text"
                        name="medicalInfo.medicalAidNumber"
                        className="medium-field"
                        value={formData.medicalInfo?.medicalAidNumber || ""}
                        onChange={handleEditChange}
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
                        onChange={handleEditChange}
                      />
                    </div>

                  </div>
                </div>

                {/* Parent 1 */}
                  <div className="section-container">
                    <div className="section-header">
                      <span className="section-header-text">4. FAMILY DETAILS (Parents/Guardians)</span>
                    </div>
                    <p className="parent-subheading"><strong>Parent 1 / Guardian</strong></p>
                    <div className="family-details-form">
                    {/* Title Dropdown */}
                    <div className="form-row">
                      <label>Title</label>
                      <select
                        className="short-field"
                        name="parent1.title"
                        value={formData.parent1?.title || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent1?.surname || ''}
                        onChange={handleEditChange}
                        required
                      />
                      <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
                      <input
                        type="text"
                        className="medium-field"
                        name="parent1.names"
                        value={formData.parent1?.names || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent1?.relationship || ''}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    {/* ID Type */}
                    <div className="form-row">
                      <label>ID Type</label>
                      <select
                        className="medium-field"
                        name="parent1.idType"
                        value={formData.parent1?.idType || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent1?.fullId || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent1?.homeAddress || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Work Address</label>
                      <textarea
                        className="text-area"
                        rows="3"
                        name="parent1.workAddress"
                        value={formData.parent1?.workAddress || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Marital Status + Occupation */}
                    <div className="form-row">
                      <label>Marital Status</label>
                      <select
                        className="medium-field"
                        name="parent1.maritalStatus"
                        value={formData.parent1?.maritalStatus || ''}
                        onChange={handleEditChange}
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
                        className="short-field"
                        name="parent1.occupation"
                        value={formData.parent1?.occupation || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Home/Work + Mobile Number */}
                    <div className="form-row">
                      <label>Home/Work No.</label>
                      <input
                        type="text"
                        className="short-field"
                        name="parent1.homeWorkNumber"
                        value={formData.parent1?.homeWorkNumber || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Mobile Number</label>
                      <input
                        type="text"
                        className="short-field"
                        name="parent1.mobileNumber"
                        value={formData.parent1?.mobileNumber || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent1?.email || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Preferred Contact */}
                    <div className="form-row">
                      <label>Preferred Method of Contact</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="parent1.preferredContact"
                        value={formData.parent1?.preferredContact || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent2?.title || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent2?.surname || ''}
                        onChange={handleEditChange}
                      />
                      <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
                      <input
                        type="text"
                        className="medium-field"
                        name="parent2.names"
                        value={formData.parent2?.names || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Relationship */}
                    <div className="form-row">
                      <label>Relationship to Learner</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="parent2.relationship"
                        value={formData.parent2?.relationship || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* ID Type */}
                    <div className="form-row">
                      <label>ID Type</label>
                      <select
                        className="medium-field"
                        name="parent2.idType"
                        value={formData.parent2?.idType || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent2?.fullId || ''}
                        onChange={handleEditChange}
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
                        value={formData.parent2?.homeAddress || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Work Address</label>
                      <textarea
                        className="text-area"
                        rows="3"
                        name="parent2.workAddress"
                        value={formData.parent2?.workAddress || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Marital Status + Occupation */}
                    <div className="form-row">
                      <label>Marital Status</label>
                      <select
                        className="medium-field"
                        name="parent2.maritalStatus"
                        value={formData.parent2?.maritalStatus || ''}
                        onChange={handleEditChange}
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
                        className="short-field"
                        name="parent2.occupation"
                        value={formData.parent2?.occupation || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Phone Numbers */}
                    <div className="form-row">
                      <label>Home/Work No.</label>
                      <input
                        type="text"
                        className="short-field"
                        name="parent2.homeWorkNumber"
                        value={formData.parent2?.homeWorkNumber || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Mobile Number</label>
                      <input
                        type="text"
                        className="short-field"
                        name="parent2.mobileNumber"
                        value={formData.parent2?.mobileNumber || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Email */}
                    <div className="form-row">
                      <label>Email Address</label>
                      <input
                        type="email"
                        className="long-field"
                        name="parent2.email"
                        value={formData.parent2?.email || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Preferred Contact */}
                    <div className="form-row">
                      <label>Preferred Method of Contact</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="parent2.preferredContact"
                        value={formData.parent2?.preferredContact || ''}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 6 - Emergency Contact */}
                <div className="section-container">
                  <div className="section-header">5. EMERGENCY CONTACT (other than parents)</div>
                  <div className="emergency-contact-form">

                    <div className="form-row">
                      <label>Surname</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="emergencyContact.surname"
                        value={formData.emergencyContact?.surname || ''}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <label>Names</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="emergencyContact.names"
                        value={formData.emergencyContact?.names || ''}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <label>Relationship to Learner</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="emergencyContact.relationship"
                        value={formData.emergencyContact?.relationship || ''}
                        onChange={handleEditChange}
                        required
                      />
                      <label className="inline-label">Mobile Number</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="emergencyContact.mobileNumber"
                        value={formData.emergencyContact?.mobileNumber || ''}
                        onChange={handleEditChange}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <label>Work Number</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="emergencyContact.workNumber"
                        value={formData.emergencyContact?.workNumber || ''}
                        onChange={handleEditChange}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 7 - Person Responsible for Account */}
                <div className="section-container">
                  <div className="section-header">
                    <span className="section-header-text">6. PERSON RESPONSIBLE FOR ACCOUNT</span>
                  </div>
                  <div className="family-details-form">
                    
                    {/* Title Dropdown */}
                    <div className="form-row">
                      <label>Title</label>
                      <select
                        className="short-field"
                        name="accountResponsible.title"
                        value={formData.accountResponsible?.title || ''}
                        onChange={handleEditChange}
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
                        value={formData.accountResponsible?.surname || ''}
                        onChange={handleEditChange}
                      />
                      <div className="label-container" style={{ marginLeft: "40px" }}>Names:</div>
                      <input
                        type="text"
                        className="medium-field"
                        name="accountResponsible.names"
                        value={formData.accountResponsible?.names || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Relationship to Learner */}
                    <div className="form-row">
                      <label>Relationship to Learner</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="accountResponsible.relationship"
                        value={formData.accountResponsible?.relationship || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* ID Type */}
                    <div className="form-row">
                      <label>ID Type</label>
                      <select
                        className="medium-field"
                        name="accountResponsible.idType"
                        value={formData.accountResponsible?.idType || ''}
                        onChange={handleEditChange}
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
                        value={formData.accountResponsible?.fullId || ''}
                        onChange={handleEditChange}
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
                        value={formData.accountResponsible?.homeAddress || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Work Address</label>
                      <textarea
                        className="text-area"
                        rows="3"
                        name="accountResponsible.workAddress"
                        value={formData.accountResponsible?.workAddress || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Marital Status + Occupation */}
                    <div className="form-row">
                      <label>Marital Status</label>
                      <select
                        className="medium-field"
                        name="accountResponsible.maritalStatus"
                        value={formData.accountResponsible?.maritalStatus || ''}
                        onChange={handleEditChange}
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
                        className="short-field"
                        name="accountResponsible.occupation"
                        value={formData.accountResponsible?.occupation || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Phone Numbers */}
                    <div className="form-row">
                      <label>Home/Work No.</label>
                      <input
                        type="text"
                        className="short-field"
                        name="accountResponsible.homeWorkNumber"
                        value={formData.accountResponsible?.homeWorkNumber || ''}
                        onChange={handleEditChange}
                      />
                      <label className="inline-label">Mobile Number</label>
                      <input
                        type="text"
                        className="short-field"
                        name="accountResponsible.mobileNumber"
                        value={formData.accountResponsible?.mobileNumber || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Email Address */}
                    <div className="form-row">
                      <label>Email Address</label>
                      <input
                        type="email"
                        className="long-field"
                        name="accountResponsible.email"
                        value={formData.accountResponsible?.email || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                    {/* Preferred Method of Contact */}
                    <div className="form-row">
                      <label>Preferred Method of Contact</label>
                      <input
                        type="text"
                        className="medium-field"
                        name="accountResponsible.preferredContact"
                        value={formData.accountResponsible?.preferredContact || ''}
                        onChange={handleEditChange}
                      />
                    </div>

                  </div>
                </div>

                {/* Submit Button */}
                <div className="submit-container">
                  <div className="submit-button-container">
                    <button type="submit" className="submit-button">Update Learner</button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </>
    );
  }

  // Render learners list with edit buttons when no learner selected
  return (
    <div className="view-learners-container">
      <h2>Edit Learner Details</h2>

      <div className="edit-search-container">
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
          <ul className="edit-suggestion-list">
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
                <th className="narrow-column">#</th> {/* Auto-number column */}
                <th className="wide-column">Full Names</th>
                <th>Reg Number</th>
                <th>ID Number</th>
                <th>Grade</th>
                <th>Registered</th>
                {/* <th>Parent Names</th> */}
                <th>Edit Learners</th>
              </tr>
            </thead>
            <tbody>
              {currentLearners.map((learner, index) => {
                const details = learner.learnerDetails;
                if (!details) return null;

                return (
                  <tr key={learner.id}>
                    <td className="narrow-column">{index + 1}</td> {/* Row number */}
                    <td className="wide-column">{`${details.name || ''} ${details.surname || ''}`}</td>
                    <td>{details.registrationNumber || 'N/A'}</td>
                    <td>{details.fullId || 'N/A'}</td>
                    <td>{details.grade || 'N/A'}</td>
                    <td>{learner.registrationDate}</td>
                    {/* <td>{details.parentName || 'N/A'}</td> */}
                    <td>
                      <button
                        className="edit-button"
                        onClick={() => handleEditClick(learner)}
                      >
                        Edit Details
                      </button>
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

export default EditDetails;
