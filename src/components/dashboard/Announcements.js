import React, { useEffect, useState } from 'react';
import '../dashboardCSS/NoteBook.css';
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc,
  doc, serverTimestamp, query, where, getDocs, updateDoc,
  getDoc
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Swal from 'sweetalert2';

const db = getFirestore();
const auth = getAuth();
const LOCAL_STORAGE_KEY = 'announcements_offline_cache';

const capitalize = str =>
  str.charAt(0).toUpperCase() + str.slice(1);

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
    case 'add': action = `📢 New Announcement Posted: "${noticeTitle}"`; break;
    case 'update': action = `✏️ Announcement Updated: "${noticeTitle}"`; break;
    case 'delete': action = `🗑️ Announcement Removed: "${noticeTitle}"`; break;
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

const moveToArchive = async (announcement) => {
  const { id, ...data } = announcement;
  await addDoc(collection(db, 'announcements', id, 'archive'), {
    ...data,
    movedAt: serverTimestamp()
  });
  await deleteDoc(doc(db, 'announcements', id));
};

const Announcements = () => {
  const [ann, setAnn] = useState([]);
  const [expired, setExpired] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [notifs, setNotifs] = useState([]);
  const [showBell, setShowBell] = useState(false);

  useEffect(() => {
    const q = collection(db, 'announcements');
    const unsub = onSnapshot(q, async snap => {
      const arr = [];
      const exp = [];
      const now = Date.now();
      for (const d of snap.docs) {
        const data = { id: d.id, ...d.data() };
        const expiry = data.expiry ? data.expiry.toDate().getTime() : null;
        if (expiry && expiry < now) {
          await moveToArchive(data);
          exp.push(data);
        } else arr.push(data);
      }
      arr.sort((a,b) => (b.pinned?1:0)-(a.pinned?1:0));
      setAnn(arr);
      setExpired(exp);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(arr));
    });

    const nq = collection(db, 'notifications');
    const unsubN = onSnapshot(nq, snap => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a,b) => b.timestamp?.seconds - a.timestamp?.seconds);
      setNotifs(items);
    });

    return () => {
      unsub(); unsubN();
    };
  }, []);

  const clear = () => {
    setSelected(null); setTitle(''); setContent('');
    setExpiryDate(''); setIsPinned(false);
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const payload = {
      title: title.trim() || `Announcement ${ann.length+1}`,
      content: content.trim(),
      pinned: isPinned,
      expiry: expiryDate ? new Date(expiryDate) : null,
      userId: user.uid,
      publishedAt: serverTimestamp(),
    };

    if (selected) {
      await updateDoc(doc(db, 'announcements', selected.id), payload);
      await createGlobalNotification(payload.title, 'update');
    } else {
      await addDoc(collection(db, 'announcements'), payload);
      await createGlobalNotification(payload.title, 'add');
    }
    clear();
    Swal.fire('Success', 'Announcement saved!', 'success');
  };

  const handleDelete = async a => {
    const res = await Swal.fire({
      title: `Delete "${a.title}"?`,
      icon: 'warning', showCancelButton: true,
      confirmButtonText: 'Yes, delete it!'
    });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, 'announcements', a.id));
      await createGlobalNotification(a.title, 'delete');
      clear();
      Swal.fire('Deleted!', 'Announcement removed', 'success');
    }
  };

  const open = a => {
    setSelected(a);
    setTitle(a.title); setContent(a.content);
    setIsPinned(a.pinned);
    setExpiryDate(a.expiry ? a.expiry.toDate().toISOString().split('T')[0] : '');
  };

  const filter = ann.filter(a => a.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="notebook-container">
      <aside className="notebook-sidebar">
        <div className="notification-header">
          <button onClick={clear} className="new-note-btn">📣 New Announcement</button>
          <span onClick={() => setShowBell(!showBell)} style={{cursor:'pointer',fontSize:'1.5rem'}}>🔔</span>
        </div>
        {showBell && (
          <div className="notification-dropdown">
            <h3>Recent Activity</h3>
            <ul className="notif-list">
              {notifs.slice(0,5).map(n=>(
                <li key={n.id}><strong>{n.user}</strong>: {n.action}</li>
              ))}
              {notifs.length === 0 && <li>No notifications yet.</li>}
            </ul>
          </div>
        )}
        <h2>Current</h2>
        <div className="search-container">
          <input
            placeholder="Search announcements..."
            value={search}
            onChange={e=>setSearch(e.target.value)}
            onFocus={()=>{}} onBlur={()=>{}}
            className="sidebar-search-input"
          />
        </div>
        <ul className="recent-notes-list">
          {filter.length===0 ? <p className="no-notes">No announcements.</p> :
            filter.map(a => (
              <li key={a.id} className="note-list-item">
                <span onClick={()=>open(a)} className="note-title-text">
                  {a.pinned && '📌 '} {a.title}
                </span>
                <button onClick={()=>handleDelete(a)}>🗑️</button>
              </li>
            ))
          }
        </ul>
        <h2>Expired</h2>
        <ul className="recent-notes-list">
          {expired.length===0 ? <p className="no-notes">No expired.</p> :
            expired.map(a => (
              <li key={a.id} className="note-list-item">
                <span className="note-title-text">
                  {a.title} (expired)
                </span>
              </li>
            ))
          }
        </ul>
      </aside>

      <main className="notebook-main">
        <h1>SHERMITEX GLOBAL ACADEMY</h1>
        <h2>Announcements</h2>
        <p className="blink-reminder" style={{textAlign:'center',margin:'-0.5rem 0 1rem',fontStyle:'italic',fontSize:'0.9rem',color:'#444'}}>
          Post official, time‑sensitive info. Expired announcements are archived but still visible.
        </p>

        <input
          placeholder="Announcement Title..."
          value={title}
          onChange={e=>setTitle(e.target.value)}
          className="note-title-input"
        />
        <label style={{ margin:'0.5rem 0', display:'block' }}>
          Expiry (optional): <input
            type="date"
            value={expiryDate}
            onChange={e=>setExpiryDate(e.target.value)}
            className="note-tags-input"
          />
        </label>
        <label><input
          type="checkbox"
          checked={isPinned}
          onChange={()=>setIsPinned(!isPinned)}
        /> Pin to top</label>
        <textarea
          placeholder="Write the announcement here"
          value={content}
          onChange={e=>setContent(e.target.value)}
          className="notebook-editor"
          style={{minHeight:'200px'}}
        />
        <button className="save-button" onClick={handleSave}>
          {selected ? '✏️ Update' : '📣 Post'}
        </button>
      </main>
    </div>
  );
};

export default Announcements;
