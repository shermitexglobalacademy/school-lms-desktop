import React, { useEffect, useState } from 'react';
import {
  getFirestore, collection, query, orderBy, onSnapshot,
  addDoc, serverTimestamp, limit
} from 'firebase/firestore';
import {
  FaEdit, FaKey, FaSignInAlt, FaInfoCircle, FaDownload
} from 'react-icons/fa';
import '../dashboardCSS/ActivityLog.css';

const db = getFirestore();

// ✅ Only responsible for logging to activityLog
export const logActivity = async (userId, type, message, metadata = {}) => {
  try {
    await addDoc(collection(db, 'activityLog'), {
      userId,
      type,
      message,
      timestamp: serverTimestamp(),
      ...metadata,
    });
  } catch (error) {
    console.error("Error logging activity:", error);
  }
};

const ActivityLog = () => {
  const [activities, setActivities] = useState([]);
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const q = query(
      collection(db, 'activityLog'),
      orderBy('timestamp', 'desc'),
      limit(200)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setActivities(data);
    });
    return () => unsubscribe();
  }, []);

  const filteredActivities = activities.filter(activity =>
    filter === 'all' || activity.type === filter
  );

  const getActivityIcon = (type) => {
    switch (type) {
      case 'profile': return <FaEdit className="icon-profile" />;
      case 'security': return <FaKey className="icon-security" />;
      case 'login': return <FaSignInAlt className="icon-login" />;
      case 'system': return <FaInfoCircle className="icon-system" />;
      default: return <FaInfoCircle className="icon-system" />;
    }
  };

  const handleExportCSV = () => {
    const csvHeader = ['User ID', 'Type', 'Message', 'Timestamp', 'IP'];
    const csvRows = [
      csvHeader.join(','),
      ...filteredActivities.map(act => [
        `"${act.userId || ''}"`,
        `"${act.type}"`,
        `"${act.message}"`,
        `"${act.timestamp?.toDate().toLocaleString() || 'Pending'}"`,
        `"${act.ip || ''}"`
      ].join(','))
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'activity_log.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Pagination logic
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentLogs = filteredActivities.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / itemsPerPage));

  const handlePageChange = (direction) => {
    if (direction === 'prev' && currentPage > 1) setCurrentPage(currentPage - 1);
    if (direction === 'next' && currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  return (
    <div className="activity-log-container">
      <h2>Activity Log</h2>

      <div className="activity-actions">
        <div className="activity-filters">
          <button onClick={() => setFilter('all')} className={filter === 'all' ? 'active' : ''}>All</button>
          <button onClick={() => setFilter('profile')} className={filter === 'profile' ? 'active' : ''}>Profile</button>
          <button onClick={() => setFilter('security')} className={filter === 'security' ? 'active' : ''}>Security</button>
          <button onClick={() => setFilter('system')} className={filter === 'system' ? 'active' : ''}>System</button>
        </div>

        <button className="export-btn" onClick={handleExportCSV}>
          <FaDownload style={{ marginRight: '6px' }} />
          Export CSV
        </button>
      </div>

      <div className="activity-list">
        {currentLogs.length === 0 ? (
          <p className="no-activity">No activities found for this filter.</p>
        ) : (
          currentLogs.map((activity) => (
            <div key={activity.id} className="activity-item">
              <div className="activity-icon">{getActivityIcon(activity.type)}</div>
              <div className="activity-details">
                <p>{activity.message}</p>
                <small>{activity.timestamp?.toDate?.()
                  ? activity.timestamp.toDate().toLocaleString()
                  : 'Pending timestamp...'}</small>
                {activity.userId && <small>User ID: {activity.userId}</small>}
                {activity.ip && <small>IP: {activity.ip}</small>}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="pagination-controls">
        <button onClick={() => handlePageChange('prev')} disabled={currentPage === 1}>Prev</button>
        <span>Page {currentPage} of {totalPages}</span>
        <button onClick={() => handlePageChange('next')} disabled={currentPage === totalPages}>Next</button>
      </div>
    </div>
  );
};

export default ActivityLog;
