import React, { useEffect, useState } from 'react';
import '../dashboardCSS/ViewAllTeachers.css';
import {
  FaUserCircle,
  FaUserPlus,
  FaEdit,
  FaTrashAlt,
  FaUser,
  FaComments,
} from 'react-icons/fa';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  getDoc,
  addDoc,
  doc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { serverTimestamp } from 'firebase/firestore';
import Swal from 'sweetalert2';
import RegisterEmployee from './RegisterEmployee';
import EmployeeDetails from './EmployeeDetails'; // 🔑 Import the details view component

const db = getFirestore();

const AllEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeContent, setActiveContent] = useState('AllEmployees');
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null); // ✅ Added

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const createNotification = async (employeeFullName, action) => {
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
        action: `${action} (${employeeFullName})`,
        timestamp: serverTimestamp(),
        image: user.photoURL || null,
        read: false,
      });
    } catch (error) {
      console.error('Failed to add notification:', error);
    }
  };

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'employees'));
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setEmployees(list);
      } catch (error) {
        console.error('Error fetching employees:', error);
        Swal.fire('Error', 'Could not load employees. Try again later.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  const handleDeleteEmployee = async (employee) => {
    const fullName = `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`.trim();

    const confirmResult = await Swal.fire({
      title: 'Are you sure?',
      text: `Delete employee: ${fullName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'No, Cancel',
    });

    if (!confirmResult.isConfirmed) return;

    const { value: reason } = await Swal.fire({
      title: 'Reason for Deletion',
      input: 'text',
      inputPlaceholder: 'Enter reason for deletion',
      inputValidator: (value) => {
        if (!value) return 'Reason is required!';
      },
      showCancelButton: true,
    });

    if (!reason) return;

    const { value: password } = await Swal.fire({
      title: 'Enter Password to Confirm',
      input: 'password',
      inputPlaceholder: 'Enter your password',
      inputAttributes: { autocapitalize: 'off' },
      showCancelButton: true,
    });

    if (password !== 'chantel@22') {
      Swal.fire('Incorrect Password', 'Employee was not deleted.', 'error');
      return;
    }

    try {
      Swal.fire('Success!', 'Employee data is pending deletion approval (Approx. 7 days)', 'success');

      const pendingRef = collection(db, 'employees', employee.id, 'deletionRequests');
      await addDoc(pendingRef, {
        reason,
        timestamp: serverTimestamp(),
        status: 'pending',
      });

      const fullNameForNotification = `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`.trim();
      await createNotification(fullNameForNotification, 'requested deletion of employee');
    } catch (error) {
      console.error('Error submitting deletion request:', error);
      Swal.fire('Error', 'Could not submit deletion request.', 'error');
    }
  };

  const filteredEmployees = employees
    .filter(({ personalDetails }) => personalDetails)
    .filter(({ personalDetails, email }) => {
      const search = searchTerm.toLowerCase();
      const fullName = `${personalDetails.firstName || ''} ${personalDetails.lastName || ''}`.toLowerCase();
      const emailLower = (email || '').toLowerCase();

      if (activeSearch) {
        return fullName === activeSearch.toLowerCase();
      }

      return fullName.includes(search) || emailLower.includes(search);
    });

  // ✅ Back button to return from profile view
  const handleBack = () => {
    setSelectedEmployee(null);
  };

  if (selectedEmployee) {
    return <EmployeeDetails selectedEmployee={selectedEmployee} onBack={handleBack} />;
  }

  return (
    <div className="view-learners-container">
      <h2 className="title">All Employees</h2>

      <div className="top-controls-container">
        <div className="search-left">
          <div className="search-wrapper">
            <input
              type="text"
              placeholder="Search by name or email"
              className="search-input"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setActiveSearch('');
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            />

            {showSuggestions && searchTerm && (
              <ul className="suggestion-list">
                {filteredEmployees.slice(0, 5).map((employee, index) => {
                  const fullName = `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`;
                  const fullId = employee.personalDetails?.fullId || 'N/A';

                  return (
                    <li
                      key={index}
                      onClick={() => {
                        setSearchTerm(fullName);
                        setActiveSearch(fullName);
                        setShowSuggestions(false);
                      }}
                      className="suggestion-item"
                    >
                      <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                      {fullName} – {fullId}
                    </li>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <li className="no-match">No matches found</li>
                )}
              </ul>
            )}
          </div>
        </div>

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

        <div className="actions-right">
          <button
            className="add-btn"
            onClick={() => {
              setEditingEmployee(null); // for clean add
              setActiveContent('registerEmployee');
            }}
          >
            <FaUserPlus /> Add Employee
          </button>
        </div>
      </div>

      {activeContent === 'registerEmployee' ? (
        <RegisterEmployee
          editData={editingEmployee}
          onBack={() => {
            setEditingEmployee(null);
            setActiveContent('AllEmployees');
          }}
        />
      ) : (
        <>
          {loading ? (
            <p>Loading employees...</p>
          ) : (
            <div className="teacher-grid">
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee, index) => (
                  <div className="teacher-card" key={employee.id || index}>
                    <div
                      className="card-options"
                      onMouseEnter={() => setActiveDropdown(index)}
                      onMouseLeave={() => setActiveDropdown(null)}
                    >
                      <button className="dots-btn">⋮</button>
                      {activeDropdown === index && (
                        <div className="dropdown-menu">
                          <button
                            onClick={() => {
                              setEditingEmployee(employee);
                              setActiveContent('registerEmployee');
                            }}
                          >
                            <FaEdit style={{ marginRight: '8px' }} />Edit
                          </button>
                          <button onClick={() => handleDeleteEmployee(employee)}>
                            <FaTrashAlt style={{ marginRight: '8px' }} />Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="teacher-image">
                      {employee.photoURL ? (
                        <img src={employee.photoURL} alt="Employee" />
                      ) : (
                        <FaUserCircle size={60} color="#aaa" />
                      )}
                    </div>

                    <h3 className="teacher-name">
                      {employee.personalDetails?.firstName || ''}{' '}
                      {employee.personalDetails?.lastName || ''}
                    </h3>
                    <p className="teacher-title">Employee</p>
                    <p className="teacher-subjects">
                      {employee.employmentSpecifics?.positionApplied
                        ? employee.employmentSpecifics.positionApplied
                        : 'Position not available'}
                    </p>

                    <div className="button-group">
                      <button
                        className="profile-btn"
                        onClick={() => setSelectedEmployee(employee)}
                      >
                        <FaUser style={{ fontSize: '12px', marginRight: 6 }} />
                        Profile
                      </button>
                      <button className="chat-btn">
                        <FaComments style={{ fontSize: '12px', marginRight: 6 }} />
                        Chat
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p>No employees found.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AllEmployees;
