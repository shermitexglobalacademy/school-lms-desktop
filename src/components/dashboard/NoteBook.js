import React, { useEffect, useState } from 'react';
import '../dashboardCSS/NoteBook.css';
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc,
  doc, updateDoc, query, where, serverTimestamp, getDoc, getDocs
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Swal from 'sweetalert2';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

const db = getFirestore();
const auth = getAuth();

const capitalize = str => str.charAt(0).toUpperCase() + str.slice(1);
const LOCAL_STORAGE_KEY = 'notebook_offline_notes';

const createNotification = async (noteTitle, actionType) => {
  const user = auth.currentUser;
  if (!user) return;

  const userDocSnap = await getDoc(doc(db, 'users', user.uid));
  const role = userDocSnap.exists() ? userDocSnap.data()?.role : 'user';

  let username = 'Unknown User';
  try {
    const usernamesQuery = query(
      collection(db, 'usernames'),
      where('email', '==', user.email)
    );
    const usernameSnapshot = await getDocs(usernamesQuery);
    if (!usernameSnapshot.empty) {
      username = usernameSnapshot.docs[0].id;
    } else if (user.displayName) {
      username = user.displayName;
    } else {
      username = user.email;
    }
  } catch {
    username = user.displayName || user.email || 'Unknown User';
  }

  let action = '';
  switch (actionType) {
    case 'add':
      action = `📝 Created Note: "${noteTitle}"`; break;
    case 'update':
      action = `📄 Updated Note: "${noteTitle}"`; break;
    case 'delete':
      action = `🗑️ Deleted Note: "${noteTitle}"`; break;
    default:
      action = `❓ Unknown Action: "${noteTitle}"`;
  }

  await addDoc(collection(db, 'notifications'), {
    user: `${capitalize(role)}: ${username}`,
    action, timestamp: serverTimestamp(),
    image: user.photoURL || null, read: false,
  });
};

const NoteBook = () => {
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [tags, setTags] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Start typing your notes here...' }),
    ],
    content: text,
    editorProps: {
      attributes: { class: 'tiptap-editor', spellcheck: true }
    },
    onUpdate: ({ editor }) => setText(editor.getHTML()),
  });

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, 'notes'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const arr = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // sort pinned notes first
      arr.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
      setNotes(arr);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(arr));
    });
    return () => unsub();
  }, []);

  const clearEditor = () => {
    setSelectedNote(null);
    setNoteTitle('');
    setText('');
    setTags('');
    setIsPinned(false);
    editor?.commands.clearContent();
  };

  const handleOpen = note => {
    setSelectedNote(note);
    setNoteTitle(note.title);
    setText(note.content);
    setTags(note.tags?.join(', ') || '');
    setIsPinned(note.pinned || false);
    editor?.commands.setContent(note.content);
  };

  const handleDelete = async (note) => {
    const result = await Swal.fire({
      title: `Delete "${note.title}"?`,
      text: "This cannot be undone!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
    });
    if (result.isConfirmed) {
      await deleteDoc(doc(db, 'notes', note.id));
      await createNotification(note.title, 'delete');
      Swal.fire('Deleted!', 'Your note has been deleted.', 'success');
      if (selectedNote?.id === note.id) clearEditor();
    }
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const trimmedTitle = noteTitle.trim() || `Note ${notes.length + 1}`;
    const notePayload = {
      title: trimmedTitle,
      content: text,
      tags: tags.split(',').map(t => t.trim()).filter(t => t),
      pinned: isPinned,
      userId: user.uid,
      timestamp: serverTimestamp(),
    };
    if (selectedNote) {
      await updateDoc(doc(db, 'notes', selectedNote.id), notePayload);
      await createNotification(trimmedTitle, 'update');
    } else {
      await addDoc(collection(db, 'notes'), notePayload);
      await createNotification(trimmedTitle, 'add');
    }
    clearEditor();
    Swal.fire('Saved!', 'Note saved successfully.', 'success');
  };

  const filteredNotes = notes.filter(n =>
    n.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="notebook-container">
      <aside className="notebook-sidebar">
        <button onClick={clearEditor} className="new-note-btn">➕ New Note</button>
        <h2>Recent Notes</h2>

        <div className="search-container">
          <input
            placeholder="Search notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            className="sidebar-search-input"
          />
          {showSuggestions && search && (
            <ul className="suggestion-list">
              {filteredNotes.slice(0, 5).map(n => (
                <li key={n.id} className="suggestion-item" onClick={() => handleOpen(n)}>📝 {n.title}</li>
              ))}
              {filteredNotes.length === 0 && <li className="no-match">No matches</li>}
            </ul>
          )}
        </div>

        <ul className="recent-notes-list">
          {filteredNotes.length === 0 ? (
            <p className="no-notes">No notes yet.</p>
          ) : (
            filteredNotes.map(n => (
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
        <h2>Personal Notebook</h2>

        <p className="blink-reminder" style={{
          textAlign: 'center',
          marginTop: '-0.5rem',
          marginBottom: '1rem',
          fontStyle: 'italic',
          fontSize: '0.9rem',
          color: '#444'
        }}>
          Good News! 😊 This note is personal, no one else can see or read it but you. 
        </p>

        <input
          placeholder="Enter note title..."
          value={noteTitle}
          onChange={e => setNoteTitle(e.target.value)}
          className="note-title-input"
        />
        <input
          placeholder="Tags (comma separated) - Optional"
          value={tags}
          onChange={e => setTags(e.target.value)}
          className="note-tags-input"
        />
        <label>
          <input
            type="checkbox"
            checked={isPinned}
            onChange={() => setIsPinned(!isPinned)}
          /> Pin note to top
        </label>

        <EditorContent editor={editor} className="notebook-editor" />
        <button className="save-button" onClick={handleSave}>💾 Save Note</button>
      </main>
    </div>
  );

};

export default NoteBook;
