import React, { useState, useEffect } from 'react';
import '../dashboardCSS/ParentEnquiries.css';
import { getAuth } from 'firebase/auth';
import { FaEnvelopeOpenText, FaPlus, FaSave, FaArrowLeft } from 'react-icons/fa';
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
  where
} from 'firebase/firestore';
import Swal from 'sweetalert2';

const db = getFirestore();
const auth = getAuth();

const ParentEnquiries = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [gradeFilter, setGradeFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newEnquiry, setNewEnquiry] = useState({
    parentName: '',
    phone: '',
    email: '',
    grade: '',
    numStudents: '',
    address: '',
    discoveryMethod: '',    
    enquiry: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Fetch all enquiries (latest first)
  useEffect(() => {
    const fetchEnquiries = async () => {
      try {
        const q = query(collection(db, 'parentEnquiries'), orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setEnquiries(data);
      } catch (error) {
        console.error('Error fetching enquiries:', error);
      }
    };
    fetchEnquiries();
  }, []);

  // Save new enquiry
  const handleSaveEnquiry = async () => {
    // Check all fields
    const { parentName, phone, email, grade, numStudents, address, enquiry, discoveryMethod } = newEnquiry;
    if (!parentName || !phone || !email || !grade || !numStudents || !address || !discoveryMethod || !enquiry) {
      Swal.fire('Incomplete Data', 'Please fill in all fields.', 'warning');
      return;
    }

    try {
      // Save to Firestore
      const docRef = await addDoc(collection(db, 'parentEnquiries'), {
        ...newEnquiry,
        timestamp: serverTimestamp()
      });

      // Notification
      await createNotification('add', newEnquiry);

      Swal.fire('Success', 'New enquiry added.', 'success');

      // Reset form
      setIsAdding(false);
      setNewEnquiry({
        parentName: '',
        phone: '',
        email: '',
        grade: '',
        numStudents: '',
        address: '',
        discoveryMethod: '',
        enquiry: ''
      });

      // Refresh enquiries list
      const q = query(collection(db, 'parentEnquiries'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setEnquiries(data);

    } catch (err) {
      console.error('Error saving enquiry:', err);
      Swal.fire('Error', 'Failed to save enquiry.', 'error');
    }
  };

  // 3️⃣ Add notification helper function
  const capitalize = (txt) => txt.charAt(0).toUpperCase() + txt.slice(1);

  const createNotification = async (actionType, enquiryData = null) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      // 1️⃣ Get user's role
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const role = userDoc.exists() ? userDoc.data()?.role : 'user';

      // 2️⃣ Get username from 'usernames' collection or fallback
      let username = 'Unknown';
      const q = query(collection(db, 'usernames'), where('email', '==', user.email));
      const snap = await getDocs(q);
      if (!snap.empty) username = snap.docs[0].id;
      else username = user.displayName || user.email;

      // 3️⃣ Build action message dynamically
      let actionDescription = '';
      if (actionType === 'add') {
        actionDescription = `${username} added an enquiry${enquiryData?.parentName ? ` for ${enquiryData.parentName}` : ''}`;
      } else if (actionType === 'delete') {
        actionDescription = `${username} deleted an enquiry${enquiryData?.parentName ? ` of ${enquiryData.parentName}` : ''}`;
      } else {
        actionDescription = `${username} performed an action`;
      }

      // 4️⃣ Add notification to Firestore
      await addDoc(collection(db, 'notifications'), {
        user: `${capitalize(role)}: ${username}`,
        action: actionDescription,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (e) {
      console.warn('Notification error:', e);
    }
  };

  // Delete enquiry
  const handleDelete = async (id) => { 
    // Step 1: Confirm deletion intent
    const confirmResult = await Swal.fire({
      title: 'Are you sure?',
      text: 'Do you want to delete this enquiry? This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'No, Cancel',
    });
    if (!confirmResult.isConfirmed) return;

    // Step 2: Ask for password
    const { value: password } = await Swal.fire({
      title: 'Enter Password to Confirm',
      input: 'password',
      inputPlaceholder: 'Enter password',
      inputAttributes: { autocapitalize: 'off' },
      showCancelButton: true,
    });

    // Step 3: Verify password
    if (password !== 'chantel@22') {
      Swal.fire('Incorrect Password', 'Enquiry was not deleted.', 'error');
      return;
    }

    // Step 4: Proceed with deletion
    try {
      const enquiryRef = doc(db, 'parentEnquiries', id);
      const enquirySnap = await getDoc(enquiryRef);
      if (!enquirySnap.exists()) {
        Swal.fire('Not Found', 'This enquiry no longer exists.', 'warning');
        return;
      }

      // Delete from main collection
      await deleteDoc(enquiryRef);

      // Call notification after deletion
      await createNotification('delete', enquirySnap.data());

      // Update state
      setEnquiries(enquiries.filter((e) => e.id !== id));

      Swal.fire('Deleted!', 'Enquiry successfully removed.', 'success');
    } catch (error) {
      console.error('Error deleting enquiry:', error);
      Swal.fire('Error', 'Failed to delete enquiry.', 'error');
    }
  };

  // Filters
  const filteredEnquiries = enquiries.filter((enq) => {
    const gradeMatch = gradeFilter
      ? enq.grade?.toLowerCase() === gradeFilter.toLowerCase()
      : true;
    const dateMatch = dateFilter
      ? new Date(enq.timestamp?.toDate()).toLocaleDateString() ===
        new Date(dateFilter).toLocaleDateString()
      : true;
    return gradeMatch && dateMatch;
  });

  // Pagination
  const totalPages = Math.ceil(filteredEnquiries.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentEnquiries = filteredEnquiries.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <div className="parent-enquiries-wrapper">
        <div className="parent-enquiries-container">
            <h2>
            <FaEnvelopeOpenText style={{ fontSize: '20px', marginRight: '8px' }} /> Parent Enquiries
            </h2>

            {/* Filters and Add Button */}
            {!isAdding && (
              <div className="parent-enquiries-controls">
                <div className="filters-left">
                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                  >
                    <option value="">All Grades</option>
                    {Array.from({ length: 13 }, (_, i) => (
                      <option key={i} value={i === 0 ? 'Grade R' : `Grade ${i}`}>
                        {i === 0 ? 'Grade R' : `Grade ${i}`}
                      </option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
                  <button
                    className="edit-button"
                    style={{ width: '180px' }}
                    onClick={() => setIsAdding(true)}
                  >
                    <FaPlus style={{ marginRight: '6px' }} /> Add New Enquiry
                  </button>
                </div>
              </div>
            )}

            {/* Add New Enquiry Form */}
            {isAdding && (
              <div className="parent-enquiries-add-form" style={{ maxWidth: '600px', margin: '20px auto' }}>
                
                {/* First row: Parent Name & Phone */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Parent Names
                    </label>
                    <input
                      type="text"
                      className="full-input"
                      placeholder="Enter parent names"
                      value={newEnquiry.parentName}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, parentName: e.target.value })}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Phone Number
                    </label>
                    <input
                      type="text"
                      className="full-input"
                      placeholder="parent phone number"
                      value={newEnquiry.phone}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, phone: e.target.value })}
                    />
                  </div>
                </div>

                {/* Second row: Email & Grade */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Parent Email
                    </label>
                    <input
                      type="email"
                      className="full-input"
                      placeholder="Enter email(Optional)"
                      value={newEnquiry.email}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, email: e.target.value })}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Grade Inquired about
                    </label>
                    <select
                      value={newEnquiry.grade}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, grade: e.target.value })}
                      style={{ width: '100%', padding: '8px', borderRadius: '8px' }}
                    >
                      <option value="">Select Grade</option>
                      {Array.from({ length: 13 }, (_, i) => (
                        <option key={i} value={i === 0 ? 'Grade R' : `Grade ${i}`}>
                          {i === 0 ? 'Grade R' : `Grade ${i}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* NEW ROW: Number of Students & Address */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Number of Students
                    </label>
                    <select
                      value={newEnquiry.numStudents}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, numStudents: e.target.value })}
                      style={{ width: '100%', padding: '8px', borderRadius: '8px' }}
                    >
                      <option value="">Select number</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5+">5+</option>
                    </select>
                  </div>

                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                      Address
                    </label>
                    <input
                      type="text"
                      className="full-input"
                      placeholder="Enter address"
                      value={newEnquiry.address}
                      onChange={(e) => setNewEnquiry({ ...newEnquiry, address: e.target.value })}
                    />
                  </div>
                </div>

                {/* Discovery Method */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                    Discovery Method
                  </label>
                  <input
                    type="text"
                    className="full-input"
                    placeholder="Where did the parent hear about us?"
                    value={newEnquiry.discoveryMethod}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, discoveryMethod: e.target.value })}
                    style={{ width: '97%', padding: '8px', borderRadius: '8px' }}
                  />
                </div>

                {/* Enquiry Textarea */}
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ display: 'block', textAlign: 'left', marginBottom: '4px' }}>
                    Enquiry (short notes)
                  </label>
                  <textarea
                    value={newEnquiry.enquiry}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, enquiry: e.target.value })}
                    rows={4}
                    placeholder="Enter short notes from parent..."
                    style={{ width: '100%', padding: '8px', borderRadius: '8px' }}
                  />
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '15px' }}>
                  <button
                    className="save-enquiry-btn"
                    onClick={handleSaveEnquiry}
                    style={{ width: '120px' }}
                  >
                    <FaSave style={{ marginRight: '6px' }} /> Save
                  </button>
                  <button
                    className="cancel-enquiry-btn"
                    onClick={() => setIsAdding(false)}
                    style={{ width: '120px' }}
                  >
                    <FaArrowLeft style={{ marginRight: '6px' }} /> Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Existing Enquiries Table */}
            {!isAdding && (
            <>
                <div className="parent-enquiries-table">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Parent Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Grade</th>
                        <th>Learners</th>
                        <th>Address</th>
                        <th>Enquiry</th>
                        <th>Date</th>
                        <th>Discovery</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentEnquiries.length > 0 ? (
                        currentEnquiries.map((item, index) => (
                          <tr key={item.id}>
                            <td>{startIndex + index + 1}</td>
                            <td>{item.parentName}</td>
                            <td>{item.phone}</td>
                            <td>{item.email || '-'}</td>
                            <td>{item.grade}</td>
                            <td>{item.numStudents || '-'}</td>
                            <td>{item.address || '-'}</td>                            
                            <td>{item.enquiry || '-'}</td>
                            <td>
                              {item.timestamp
                                ? new Date(item.timestamp.toDate()).toLocaleDateString()
                                : 'N/A'}
                            </td>
                            <td>{item.discoveryMethod || '-'}</td>
                            <td>
                              <select
                                className="action-dropdown"
                                onChange={(e) => {
                                  if (e.target.value === 'delete') handleDelete(item.id);
                                  e.target.value = '';
                                }}
                              >
                                <option value="">Select</option>
                                <option value="delete">🗑️ Delete Enquiry</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="11" style={{ textAlign: 'center' }}>
                            No enquiries found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="pagination-controls">
                <button
                    onClick={() => handlePageChange('prev')}
                    disabled={currentPage === 1}
                    className={currentPage === 1 ? 'disabled' : ''}
                >
                    Prev
                </button>
                <span>Page {currentPage} of {totalPages}</span>
                <button
                    onClick={() => handlePageChange('next')}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className={(currentPage === totalPages || totalPages === 0) ? 'disabled' : ''}
                >
                    Next
                </button>
                </div>
            </>
            )}
        </div>
  </div>
  );
};

export default ParentEnquiries;
