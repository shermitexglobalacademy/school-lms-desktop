import React, { useEffect, useState } from 'react';
import '../dashboardCSS/SubjectsAndClasses.css';
import Swal from 'sweetalert2';
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  getDoc,
  query,
  where,
  getDocs,
  doc,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const db = getFirestore();
const auth = getAuth();

function parseClassNameNumeric(name) {
  // Example class names: "Grade 1 1", "Grade 2 10", "Grade 3 5"
  // Regex: Grade <gradeNumber> <suffixNumber>
  const match = name.match(/Grade\s+(\d+)\s*(\d*)/i);
  if (!match) return { grade: 999, suffix: 999 }; // push unknown to end

  const grade = parseInt(match[1], 10);
  const suffix = match[2] ? parseInt(match[2], 10) : 0; // default suffix 0 if missing

  return { grade, suffix };
}

function sortClassesByGradeAndNumericSuffix(a, b) {
  const aParsed = parseClassNameNumeric(a.name);
  const bParsed = parseClassNameNumeric(b.name);

  if (aParsed.grade !== bParsed.grade) {
    return aParsed.grade - bParsed.grade;
  }
  return aParsed.suffix - bParsed.suffix;
}


const SubjectsAndClasses = () => {
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [view, setView] = useState('default');
  const [subjectName, setSubjectName] = useState('');
  const [subjectClasses, setSubjectClasses] = useState([]);
  const [newClassGrade, setNewClassGrade] = useState('');
  const [newClassName, setNewClassName] = useState('');

  const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  const handleBack = () => setView('default');

  const showAlert = (title, icon = 'info') => {
    Swal.fire({ title, icon, timer: 2000, showConfirmButton: false });
  };

  const confirmDelete = async (type, id, name) => {
    const result = await Swal.fire({
      title: `Delete ${type}?`,
      text: `Are you sure you want to delete "${name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
      await deleteDoc(doc(db, type === 'Subject' ? 'subjects' : 'classes', id));
      await createNotification(name, type === 'Subject' ? 'delete-subject' : 'delete-class');
      showAlert(`${type} deleted`, 'success');
    }
  };

  const createNotification = async (eventTitle, actionType) => {
    const user = auth.currentUser;
    if (!user) return;
    const userDocSnap = await getDoc(doc(db, "users", user.uid));
    const role = userDocSnap.exists() ? userDocSnap.data()?.role : "user";

    let username = user.displayName || user.email || "Unknown User";
    try {
      const usernamesQuery = query(collection(db, "usernames"), where("email", "==", user.email));
      const usernameSnapshot = await getDocs(usernamesQuery);
      if (!usernameSnapshot.empty) username = usernameSnapshot.docs[0].id;
    } catch {}

    const actionText =
      actionType === 'add-subject' ? `📘 Added Subject: "${eventTitle}"`
      : actionType === 'add-class' ? `🏫 Added Class: "${eventTitle}"`
      : actionType === 'delete-subject' ? `🗑️ Deleted Subject: "${eventTitle}"`
      : actionType === 'delete-class' ? `🗑️ Deleted Class: "${eventTitle}"`
      : `❓ Unknown Action: "${eventTitle}"`;

    await addDoc(collection(db, 'notifications'), {
      user: `${capitalize(role)}: ${username}`,
      action: actionText,
      timestamp: serverTimestamp(),
      image: user.photoURL || null,
      read: false,
    });
  };

  const handleAddSubjectForm = async (e) => {
    e.preventDefault();
    if (!subjectName) return showAlert("Subject name is required", "error");
    if (subjectClasses.length === 0) return showAlert("Select at least one class", "error");

    const formatted = capitalize(subjectName.trim());

    try {
      await addDoc(collection(db, 'subjects'), {
        name: formatted,
        classes: subjectClasses,
        createdAt: serverTimestamp(),
      });
      await createNotification(formatted, 'add-subject');
      showAlert("Subject added successfully", "success");
      setSubjectName('');
      setSubjectClasses([]);
      setView('default');
    } catch {
      showAlert("Failed to add subject", "error");
    }
  };

  const handleAddClassForm = async (e) => {
    e.preventDefault();
    if (!newClassGrade || !newClassName) return showAlert("Grade and suffix required", "error");

    const fullClass = `${capitalize(newClassGrade)}${newClassName.toUpperCase()}`;
    try {
      await addDoc(collection(db, 'classes'), {
        name: fullClass,
        createdAt: serverTimestamp(),
      });
      await createNotification(fullClass, 'add-class');
      showAlert("Class added successfully", "success");
      setNewClassGrade('');
      setNewClassName('');
      setView('default');
    } catch {
      showAlert("Failed to add class", "error");
    }
  };

  useEffect(() => {
    const unsubSubjects = onSnapshot(
      collection(db, 'subjects'),
      (snapshot) => {
        setSubjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => {
        console.error("Subjects snapshot error:", error);
      }
    );

    const unsubClasses = onSnapshot(
      collection(db, 'classes'),
      (snapshot) => {
        setClasses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => {
        console.error("Classes snapshot error:", error);
      }
    );

    const unsubStudents = onSnapshot(
      collection(db, 'students'),
      (snapshot) => {
        setStudents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => {
        console.error("Students snapshot error:", error);
      }
    );

    return () => {
      unsubSubjects();
      unsubClasses();
      unsubStudents();
    };
  }, []);


  const getStudentCount = (className) =>
    students.filter((s) => s.className === className).length;

  return (
    <div className="subjects-container">
      <h1 className="subjects-header">Subjects and Classes</h1>
      <p className="subjects-intro">
        This page is intended for school staff to manage and organize subjects and classes across all grades.
      </p>

      {view === 'default' && (
        <div className="subjects-actions">
          <button className="add-subject-btn" onClick={() => setView('subjects')}>📘 Show All Subjects</button>
          <button className="add-class-btn" onClick={() => setView('classes')}>🏫 Show All Classes</button>
          <button className="add-subject-btn" onClick={() => setView('add-subject')}>➕ Add Subject</button>
          <button className="add-class-btn" onClick={() => setView('add-class')}>➕ Add Class</button>
        </div>
      )}

      {['subjects', 'classes', 'add-subject', 'add-class'].includes(view) && (
        <button onClick={handleBack} className="back-btn">← Back to Page Menu</button>
      )}

      {view === 'subjects' && (
        <div className="subjects-list">
          {subjects.map((subj) => (
            <div className="subject-card" key={subj.id}>
              <h3>{subj.name}</h3>
              <p><strong>Classes:</strong> {subj.classes?.join(', ') || 'None'}</p>
              <div className="card-actions">
                <button onClick={() => confirmDelete('Subject', subj.id, subj.name)}>🗑️ Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'classes' && (
        <div className="subjects-list">
          {[...classes]
            .sort(sortClassesByGradeAndNumericSuffix)
            .map((cls) => (
              <div className="subject-card" key={cls.id}>
                <h3>{cls.name}</h3>
                <p><strong>Students:</strong> {getStudentCount(cls.name)}</p>
                <div className="card-actions">
                  <button onClick={() => confirmDelete('Class', cls.id, cls.name)}>🗑️ Delete</button>
                </div>
              </div>
            ))}
        </div>
      )}

      {view === 'add-subject' && (
        <div className="form-wrapper">
          <form className="subject-form" onSubmit={handleAddSubjectForm}>
            <h2>Add New Subject</h2>
            <input
              type="text"
              placeholder="Subject Name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              required
            />
            <label>Select Classes:</label>
            <div className="checkbox-grid">
              {[...classes]
                .sort(sortClassesByGradeAndNumericSuffix)
                .map((cls) => (
                  <label key={cls.id}>
                    <input
                      type="checkbox"
                      value={cls.name}
                      checked={subjectClasses.includes(cls.name)}
                      onChange={(e) => {
                        const updated = e.target.checked
                          ? [...subjectClasses, cls.name]
                          : subjectClasses.filter(c => c !== cls.name);
                        setSubjectClasses(updated);
                      }}
                    />
                    {cls.name}
                  </label>
                ))}
            </div>
            <button type="submit" className="save-btn">Add Subject</button>
          </form>
        </div>
      )}

      {view === 'add-class' && (
        <div className="form-wrapper">
          <form className="subject-form" onSubmit={handleAddClassForm}>
            <h2>Add New Class</h2>
            <select
              value={newClassGrade}
              onChange={(e) => setNewClassGrade(e.target.value)}
              required
            >
              <option value="">Select Grade</option>
              <option>Grade R</option>
              {[...Array(12)].map((_, i) => (
                <option key={i}>Grade {i + 1}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Class Suffix (e.g., A, B, C)"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              required
            />
            <button type="submit" className="save-btn">Add Class</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default SubjectsAndClasses;
