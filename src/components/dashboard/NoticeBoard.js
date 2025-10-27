import React, { useEffect, useState } from 'react';
import '../dashboardCSS/NoteBook.css';
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc,
  doc, serverTimestamp, query, getDoc, getDocs, updateDoc,
  where
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Swal from 'sweetalert2';

const db = getFirestore();
const auth = getAuth();
const LOCAL_STORAGE_KEY = 'noticeboard_offline_notices';

const capitalize = str => str.charAt(0).toUpperCase() + str.slice(1);

const createGlobalNotification = async (noticeTitle, actionType) => {
  const user = auth.currentUser;
  if (!user) return;

  const userDoc = await getDoc(doc(db, 'users', user.uid));
  const role = userDoc.exists() ? userDoc.data().role : 'user';

  let username = user.displayName || user.email || 'Unknown User';
  try {
    const usernamesQuery = query(
      collection(db, 'usernames'),
      where('email', '==', user.email)
    );
    const snapshot = await getDocs(usernamesQuery);
    if (!snapshot.empty) {
      username = snapshot.docs[0].id;
    }
  } catch {}

  let action = '';
  switch (actionType) {
    case 'add': action = `📢 New Notice Posted: "${noticeTitle}"`; break;
    case 'update': action = `✏️ Notice Updated: "${noticeTitle}"`; break;
    case 'delete': action = `🗑️ Notice Removed: "${noticeTitle}"`; break;
    default: action = `📌 Action on: "${noticeTitle}"`;
  }

  await addDoc(collection(db, 'notifications'), {
    user: `${capitalize(role)}: ${username}`,
    action,
    timestamp: serverTimestamp(),
    image: user.photoURL || null,
    read: false,
    isGlobal: true,
  });
};

const NoticeBoard = () => {
  const [notices, setNotices] = useState([]);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showBell, setShowBell] = useState(false);

  useEffect(() => {
    const q = collection(db, 'notices');
    const unsub = onSnapshot(q, snap => {
      const arr = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      arr.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
      setNotices(arr);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(arr));
    });

    const n = query(collection(db, 'notifications'));
    const unsubNotifs = onSnapshot(n, snap => {
      const nots = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      nots.sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds);
      setNotifications(nots);
    });

    return () => {
      unsub();
      unsubNotifs();
    };
  }, []);

  const clearFields = () => {
    setSelectedNotice(null);
    setNoticeTitle('');
    setNoticeContent('');
    setIsPinned(false);
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const title = noticeTitle.trim() || `Notice ${notices.length + 1}`;
    const payload = {
      title,
      content: noticeContent.trim(),
      pinned: isPinned,
      userId: user.uid,
      timestamp: serverTimestamp(),
    };

    if (selectedNotice) {
      await updateDoc(doc(db, 'notices', selectedNotice.id), payload);
      await createGlobalNotification(title, 'update');
    } else {
      await addDoc(collection(db, 'notices'), payload);
      await createGlobalNotification(title, 'add');
    }

    clearFields();
    Swal.fire('Success', 'Notice saved successfully!', 'success');
  };

  const handleDelete = async (notice) => {
    const result = await Swal.fire({
      title: `Delete "${notice.title}"?`,
      text: 'This action is permanent.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
      await deleteDoc(doc(db, 'notices', notice.id));
      await createGlobalNotification(notice.title, 'delete');
      Swal.fire('Deleted', 'Notice removed.', 'success');

      if (selectedNotice?.id === notice.id) clearFields();
    }
  };

  const handleOpen = (notice) => {
    setSelectedNotice(notice);
    setNoticeTitle(notice.title);
    setNoticeContent(notice.content);
    setIsPinned(notice.pinned || false);
  };

  const filteredNotices = notices.filter(n =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="notebook-container">
      <aside className="notebook-sidebar">
        <div className="notification-header">
          <button onClick={clearFields} className="new-note-btn">➕ New Notice</button>
          <span className="notif-bell" onClick={() => setShowBell(!showBell)} style={{ cursor: 'pointer', fontSize: '1.5rem' }}>
            🔔
          </span>
        </div>

        {showBell && (
          <div className="notification-dropdown">
            <h3 style={{ marginTop: 0 }}>Recent Activity</h3>
            <ul className="notif-list">
              {notifications.slice(0, 5).map(n => (
                <li key={n.id}><strong>{n.user}</strong>: {n.action}</li>
              ))}
              {notifications.length === 0 && <li>No notifications yet.</li>}
            </ul>
          </div>
        )}

        <h2>All Notices</h2>
        <div className="search-container">
          <input
            placeholder="Search notices..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            className="sidebar-search-input"
          />
          {showSuggestions && search && (
            <ul className="suggestion-list">
              {filteredNotices.slice(0, 5).map(n => (
                <li key={n.id} className="suggestion-item" onClick={() => handleOpen(n)}>
                  📢 {n.title}
                </li>
              ))}
              {filteredNotices.length === 0 && <li className="no-match">No matches</li>}
            </ul>
          )}
        </div>
        <ul className="recent-notes-list">
          {filteredNotices.length === 0 ? (
            <p className="no-notes">No notices yet.</p>
          ) : (
            filteredNotices.map(n => (
              <li key={n.id} className="note-list-item">
                <span className="note-title-text" onClick={() => handleOpen(n)}>
                  {n.pinned && '📌 '} {n.title}
                </span>
                <button onClick={() => handleDelete(n)}>🗑️</button>
              </li>
            ))
          )}
        </ul>
      </aside>

      <main className="notebook-main">
        <h1>SHERMITEX GLOBAL ACADEMY</h1>
        <h2>Notice Board</h2>
        <p className="blink-reminder" style={{
          textAlign: 'center',
          marginTop: '-0.5rem',
          marginBottom: '1rem',
          fontStyle: 'italic',
          fontSize: '0.9rem',
          color: '#444'
        }}>
          📢 Post important updates here. All users can see these notices.
        </p>

        <input
          placeholder="Enter notice title..."
          value={noticeTitle}
          onChange={e => setNoticeTitle(e.target.value)}
          className="note-title-input"
        />
        <label style={{ display: 'block', marginBottom: '0.5rem' }}>
          <input
            type="checkbox"
            checked={isPinned}
            onChange={() => setIsPinned(!isPinned)}
          /> Pin this notice to the top
        </label>
        <textarea
          placeholder="Write the notice here..."
          value={noticeContent}
          onChange={e => setNoticeContent(e.target.value)}
          className="notebook-editor"
          style={{ minHeight: '200px' }}
        />
        <button className="save-button" onClick={handleSave}>
          {selectedNotice ? '✏️ Update Notice' : '📢 Post Notice'}
        </button>
      </main>
    </div>
  );
};

export default NoticeBoard;
