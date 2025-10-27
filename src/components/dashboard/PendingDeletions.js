import React, { useEffect, useState } from 'react';
import {
  collection,
  collectionGroup,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  where,
  getDoc,
  addDoc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebase';
import Swal from 'sweetalert2';
import { FaUserCircle } from 'react-icons/fa';
import '../dashboardCSS/PendingDeletions.css';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const createNotification = async (action, learnerName) => {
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
    action: `${action} (${learnerName})`,
    timestamp: serverTimestamp(),
    image: user.photoURL || null,
    read: false,
  });
};

const PendingDeletions = () => {
  const [list, setList] = useState([]);
  const [viewHistory, setViewHistory] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSearch, setActiveSearch] = useState('');
  const perPage = 10;

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchList();
    if (!viewHistory) cleanupOld();
  }, [viewHistory]);

  const fetchList = async () => {
    const arr = [];

    if (viewHistory) {
      const historySnap = await getDocs(collection(db, 'studentDeletionHistory'));
      historySnap.forEach((docSnap) => {
        const d = docSnap.data();
        arr.push({
          reqId: docSnap.id,
          name: d.name,
          regNumber: d.regNumber,
          grade: d.deletedLearnerData?.learnerDetails?.grade || '',
          reason: d.reason,
          requestedOn: d.requestedAt?.toDate().toLocaleDateString() || '',
          status: d.status || 'approved',
        });
      });
    } else {
      const studentsS = await getDocs(collection(db, 'students'));

      for (const sdoc of studentsS.docs) {
        const { learnerDetails } = sdoc.data();
        const reqs = await getDocs(collection(db, 'students', sdoc.id, 'deletionRequests'));

        reqs.forEach(r => {
          const d = r.data();
          arr.push({
            studentId: sdoc.id,
            reqId: r.id,
            name: `${learnerDetails.name} ${learnerDetails.surname}`,
            grade: learnerDetails.grade,
            regNumber: learnerDetails.fullId || learnerDetails.registrationNumber || '',
            reason: d.reason,
            requestedOn: d.timestamp?.toDate().toLocaleDateString() || '',
            status: d.status
          });
        });
      }
    }

    setList(arr);
  };

  const cleanupOld = async () => {
    const threshold = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const studentsS = await getDocs(collection(db, 'students'));

    for (const sdoc of studentsS.docs) {
      const reqs = await getDocs(collection(db, 'students', sdoc.id, 'deletionRequests'));

      for (const rdoc of reqs.docs) {
        const d = rdoc.data();
        if (d.status === 'pending' && d.timestamp?.toDate().getTime() < threshold) {
          await updateDoc(doc(db, 'students', sdoc.id, 'deletionRequests', rdoc.id), {
            status: 'expired'
          });
          await createNotification('pending deletion expired for', `${sdoc.data().learnerDetails.name} ${sdoc.data().learnerDetails.surname}`);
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

    const learnerRef = doc(db, 'students', item.studentId);
    const learnerDoc = await getDoc(learnerRef);
    if (!learnerDoc.exists()) {
      Swal.fire('Error', 'Learner data not found.', 'error');
      return;
    }

    const learnerData = learnerDoc.data();
    const fullName = `${learnerData.learnerDetails?.name || ''} ${learnerData.learnerDetails?.surname || ''}`;
    const regNumber = learnerData.learnerDetails?.fullId || '';

    const q = query(
      collection(db, 'studentDeletionHistory'),
      where('regNumber', '==', regNumber),
      where('status', '==', 'pending')
    );
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      for (const docSnap of snapshot.docs) {
        await updateDoc(doc(db, 'studentDeletionHistory', docSnap.id), {
          approvedAt: serverTimestamp(),
          approvedBy: {
            uid: user.uid,
            email: user.email,
            role,
          },
          status: 'approved',
        });
      }
    } else {
      await addDoc(collection(db, 'studentDeletionHistory'), {
        name: fullName,
        regNumber,
        deletedLearnerData: learnerData,
        reason: item.reason || 'No reason provided',
        approvedAt: serverTimestamp(),
        approvedBy: {
          uid: user.uid,
          email: user.email,
          role,
        },
        status: 'approved',
        requestedAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'students', item.studentId, 'deletionRequests', item.reqId), {
      status: 'approved',
      resolvedAt: serverTimestamp(),
    });

    await deleteDoc(learnerRef);

    await createNotification('approved deletion for', fullName);

    Swal.fire('Deleted', `${fullName} has been removed.`, 'success');
    fetchList();
  };

  const handleIgnore = async (item) => {
    await updateDoc(doc(db, 'students', item.studentId, 'deletionRequests', item.reqId), {
      status: 'ignored',
      resolvedAt: serverTimestamp(),
    });

    const learnerReg = item.regNumber || '';
    const q = query(
      collection(db, 'studentDeletionHistory'),
      where('regNumber', '==', learnerReg),
      where('status', '==', 'pending')
    );
    const snapshot = await getDocs(q);
    snapshot.forEach(async (docSnap) => {
      await updateDoc(doc(db, 'studentDeletionHistory', docSnap.id), {
        status: 'ignored',
        resolvedAt: serverTimestamp(),
      });
    });

    await createNotification('ignored deletion of', item.name);
    Swal.fire('Ignored', `Deletion request ignored for ${item.name}.`, 'info');
    fetchList();
  };

  const filtered = list
    .filter(i => viewHistory ? i.status !== 'pending' : i.status === 'pending')
    .filter(i => i.name.toLowerCase().includes((activeSearch || searchTerm).toLowerCase()))
    .filter(i => gradeFilter ? i.grade === gradeFilter : true);

  const totalPages = Math.ceil(filtered.length / perPage);
  const slice = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  return (
    <div className="promote-container">
      <h2>{viewHistory ? 'Deletion History' : 'Pending Deletions'}</h2>
      {!viewHistory && (
        <>
          <div className="pending-search-container">
            <input
              type="text"
              placeholder="Search by name or reg number..."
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
              <ul className="pending-suggestion-list">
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
        <div className="filter-container">
          <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)}>
            <option value="">All Grades</option>
            {['Grade R', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)].map(g =>
              <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <button className="clear-filter-btn" onClick={() => { setViewHistory(!viewHistory); setCurrentPage(1); }}>
          {viewHistory ? 'View Pending Requests' : 'View Deletion History'}
        </button>
      </div>

      <table className="learners-table">
        <thead>
          <tr>
            <th className="narrow-column">#</th>
            <th>Full Names</th>
            <th>Reg Number</th>
            <th>Grade</th>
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
              <td>{i.grade}</td>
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
        </tbody>
      </table>

      <div className="pagination-controls">
        <button onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 1}>Prev</button>
        <span>Page {currentPage} of {totalPages || 1}</span>
        <button onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages}>Next</button>
      </div>
    </div>
  );
};

export default PendingDeletions;
