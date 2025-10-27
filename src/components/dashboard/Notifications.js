// Notifications.js
import React, { useEffect, useState } from 'react';
import '../dashboardCSS/Notifications.css';
import { FaUserCircle } from 'react-icons/fa';
import {
  getFirestore,
  collection,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';

const db = getFirestore();

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  useEffect(() => {
    const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(notifData);
    });
    return () => unsubscribe();
  }, []);

  // Pagination Logic
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentNotifications = notifications.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(1, Math.ceil(notifications.length / itemsPerPage));

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    } else if (direction === 'next' && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <div className="notifications-container">
      <h2 className="notif-title">All Notifications</h2>

      {currentNotifications.map((notif) => (
        <div key={notif.id} className="notification-card">
          <div className="notification-item full-list">
            <div className="notif-avatar">
              {notif.image ? (
                <img src={notif.image} alt="avatar" className="avatar-img" />
              ) : (
                <FaUserCircle />
              )}
            </div>
            <div className="notif-info">
              <strong>{notif.user}</strong> {notif.action}
              <div className="notif-time">
                {notif.timestamp?.toDate
                  ? new Date(notif.timestamp.toDate()).toLocaleString()
                  : ''}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Pagination Controls */}
      <div className="pagination-controls">
        <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>
          Prev
        </button>
        <span>
          Page {currentPage} of {totalPages}
        </span>
        <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>
          Next
        </button>
      </div>
    </div>
  );
};

export default Notifications;
