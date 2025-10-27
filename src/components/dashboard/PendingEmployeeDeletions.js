
// ✅ File: PendingEmployeeDeletions.js (Updated to fetch from employeeDeletionHistory)
import React, { useEffect, useState } from 'react';
import {
  collection, getDocs, updateDoc, deleteDoc, doc, serverTimestamp, query, where, addDoc, getDoc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { FaUserCircle } from 'react-icons/fa';
import Swal from 'sweetalert2';
import { db } from '../../firebase';
import '../dashboardCSS/PendingTeacherDeletions.css';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const createNotification = async (action, employeeName) => {
  const auth = getAuth();
  const user = auth.currentUser;
  if (!user) return;

  const userDoc = await getDoc(doc(db, 'users', user.uid));
  const role = userDoc.exists() ? userDoc.data()?.role : 'user';

  const usernamesQuery = query(collection(db, 'usernames'), where('email', '==', user.email));
  const usernameSnapshot = await getDocs(usernamesQuery);
  let username = user.email;
  if (!usernameSnapshot.empty) username = usernameSnapshot.docs[0].id;

  await addDoc(collection(db, 'notifications'), {
    user: `${capitalize(role)}: ${username}`,
    action: `${capitalize(role)}: ${username} ${action} Employee ${employeeName}`,
    timestamp: serverTimestamp(),
    image: user.photoURL || null,
    read: false,
  });
};

const PendingEmployeeDeletions = () => {
  const [list, setList] = useState([]);
  const [viewHistory, setViewHistory] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    fetchList();
    cleanupOld();
  }, [viewHistory]);

  const fetchList = async () => {
    const arr = [];

    const employeeDocs = await getDocs(collection(db, 'employees'));
    for (const docSnap of employeeDocs.docs) {
      const { personalDetails } = docSnap.data();
      const reqs = await getDocs(collection(db, 'employees', docSnap.id, 'deletionRequests'));

      reqs.forEach(r => {
        const data = r.data();
        arr.push({
          employeeId: docSnap.id,
          reqId: r.id,
          name: `${personalDetails?.firstName || ''} ${personalDetails?.lastName || ''}`,
          regNumber: personalDetails?.fullId || '',
          reason: data.reason,
          requestedOn: data.timestamp?.toDate().toLocaleDateString() || '',
          status: data.status,
        });
      });
    }

    // ✅ Fetch from employeeDeletionHistory collection
    const historySnap = await getDocs(collection(db, 'employeeDeletionHistory'));
    historySnap.forEach(docSnap => {
      const data = docSnap.data();
      const fullName = data.deletedEmployeeData?.personalDetails?.firstName + ' ' + data.deletedEmployeeData?.personalDetails?.lastName;
      arr.push({
        employeeId: null,
        reqId: docSnap.id,
        name: fullName || 'Unknown',
        regNumber: data.deletedEmployeeData?.personalDetails?.fullId || '',
        reason: data.reason || 'No reason provided',
        requestedOn: data.approvedAt?.toDate().toLocaleDateString() || '',
        status: 'approved',
      });
    });

    setList(arr);
  };

  const cleanupOld = async () => {
    const threshold = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const employeesSnap = await getDocs(collection(db, 'employees'));

    for (const docSnap of employeesSnap.docs) {
      const { personalDetails } = docSnap.data();
      const reqs = await getDocs(collection(db, 'employees', docSnap.id, 'deletionRequests'));

      for (const r of reqs.docs) {
        const data = r.data();
        if (data.status === 'pending' && data.timestamp?.toDate().getTime() < threshold) {
          await updateDoc(doc(db, 'employees', docSnap.id, 'deletionRequests', r.id), {
            status: 'expired',
          });
          await createNotification('deletion request expired for', `${personalDetails?.firstName} ${personalDetails?.lastName}`);
        }
      }
    }
  };

  const handleApprove = async (item) => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;
  
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const role = userDoc.exists() ? userDoc.data()?.role : null;
  
    if (role !== 'admin') {
      Swal.fire('Access Denied', 'Only admins can approve deletions.', 'error');
      return;
    }
  
    const employeeRef = doc(db, 'employees', item.employeeId);
    const employeeDoc = await getDoc(employeeRef);
    const employeeData = employeeDoc.exists() ? employeeDoc.data() : null;
  
    if (!employeeData) {
      Swal.fire('Error', 'Employee data not found.', 'error');
      return;
    }
  
    // ✅ Save to central deletion history
    await addDoc(collection(db, 'employeeDeletionHistory'), {
      name: `${employeeData.personalDetails?.firstName || ''} ${employeeData.personalDetails?.lastName || ''}`,
      regNumber: employeeData.personalDetails?.fullId || '',
      deletedEmployeeData: employeeData,
      reason: item.reason,
      approvedAt: serverTimestamp(),
      approvedBy: {
        uid: user.uid,
        email: user.email,
      },
    });
  
    // ✅ Mark deletion request as approved
    await updateDoc(doc(db, 'employees', item.employeeId, 'deletionRequests', item.reqId), {
      status: 'approved',
      resolvedAt: serverTimestamp(),
    });
  
    // ✅ Delete employee document
    await deleteDoc(employeeRef);
  
    // ✅ Log notification
    await createNotification('approved deletion for', item.name);
  
    Swal.fire('Deleted', `${item.name} has been removed.`, 'success');
    fetchList();
  };  

  const handleIgnore = async (item) => {
    await updateDoc(doc(db, 'employees', item.employeeId, 'deletionRequests', item.reqId), {
      status: 'ignored',
      resolvedAt: serverTimestamp(),
    });
    await createNotification('ignored deletion of', item.name);
    Swal.fire('Ignored', `Deletion request ignored for ${item.name}.`, 'info');
    fetchList();
  };

  const filtered = list
    .filter(i => viewHistory ? i.status !== 'pending' : i.status === 'pending')
    .filter(i => i.name.toLowerCase().includes((activeSearch || searchTerm).toLowerCase()));

  const totalPages = Math.ceil(filtered.length / perPage);
  const slice = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  return (
    <div className="promote-container">
      <h2>{viewHistory ? 'Deletion History' : 'Pending Employee Deletions'}</h2>

      {!viewHistory && (
        <>
          <div className="pending-teacher-search-container">
            <input
              type="text"
              placeholder="Search by name or ID..."
              className="search-input"
              value={searchTerm}
              onChange={e => {
                setSearchTerm(e.target.value);
                setActiveSearch('');
                setCurrentPage(1);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            />

            {showSuggestions && searchTerm && (
              <ul className="pending-teacher-suggestion-list">
                {filtered.slice(0, 5).map((i, idx) => (
                  <li
                    key={idx}
                    onClick={() => {
                      setActiveSearch(i.name);
                      setShowSuggestions(false);
                      setCurrentPage(1);
                    }}
                    className="suggestion-item"
                  >
                    <FaUserCircle style={{ marginRight: '8px', color: '#555' }} />
                    {i.name} – {i.regNumber}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      <div className="promote-controls">
        <button className="clear-filter-btn" onClick={() => { setViewHistory(!viewHistory); setCurrentPage(1); }}>
          {viewHistory ? 'View Pending Requests' : 'View Deletion History'}
        </button>
      </div>

      <table className="learners-table">
        <thead>
          <tr>
            <th className="narrow-column">#</th>
            <th>Full Names</th>
            <th>ID Number</th>
            <th>Reason</th>
            <th>Requested On</th>
            <th>Status</th>
            {!viewHistory && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {slice.map((i, idx) => (
            <tr key={i.reqId}>
              <td className="narrow-column">{(currentPage - 1) * perPage + idx + 1}</td>
              <td>{i.name}</td>
              <td>{i.regNumber}</td>
              <td>{i.reason}</td>
              <td>{i.requestedOn}</td>
              <td><span className={`action-tag ${i.status}`}>{i.status}</span></td>
              {!viewHistory && (
                <td>
                  <div className="action-dropdown">
                    <button className="dropdown-button">Actions ▼</button>
                    <div className="dropdown-menu">
                      <div onClick={() => handleApprove(i)}>✅ Approve</div>
                      <div onClick={() => handleIgnore(i)}>🚫 Ignore</div>
                    </div>
                  </div>
                </td>
              )}
            </tr>
          ))}
          {slice.length === 0 && (
            <tr>
              <td colSpan={viewHistory ? 6 : 7} style={{ textAlign: 'center', padding: '20px' }}>
                No records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="pagination-controls">
        <button onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Prev</button>
        <span>Page {currentPage} of {totalPages || 1}</span>
        <button onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage >= totalPages}>Next</button>
      </div>
    </div>
  );
};

export default PendingEmployeeDeletions;
