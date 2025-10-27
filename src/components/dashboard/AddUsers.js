import React, { useState } from 'react';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import '../dashboardCSS/AddUsers.css';

const AddUsers = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    role: 'admin',
    password: '',
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const auth = getAuth();
    const db = getFirestore();
    const { name, email, username, role, password } = formData;

    setLoading(true);

    try {
      // Check if username is already taken
      const usernameDoc = await getDoc(doc(db, 'usernames', username));
      if (usernameDoc.exists()) {
        Swal.fire({
          icon: 'error',
          title: 'Username already exists',
          text: 'Please choose another username.',
        });
        setLoading(false);
        return;
      }

      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;

      // 2. Add to Firestore users collection
      await setDoc(doc(db, 'users', uid), {
        name,
        email,
        photoURL: '',
        role,
      });

      // 3. Add to usernames collection
      await setDoc(doc(db, 'usernames', username), {
        email,
      });

      Swal.fire({
        icon: 'success',
        title: 'User created!',
        text: `${name} has been successfully added.`,
      });

      setFormData({
        name: '',
        email: '',
        username: '',
        role: 'admin',
        password: '',
      });
    } catch (error) {
      console.error('Error creating user:', error.message);
      Swal.fire({
        icon: 'error',
        title: 'Failed to create user',
        text: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-user-container">
      <h2>Add New User</h2>
      <form className="add-user-form" onSubmit={handleCreateUser}>
        <div className="image-placeholder">
          <div className="circle-avatar">+</div>
          <p>Add Photo (coming soon)</p>
        </div>

        <input
          type="text"
          name="name"
          placeholder="Full Name"
          value={formData.name}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="username"
          placeholder="Username"
          value={formData.username}
          onChange={handleChange}
          required
        />

        <input
          type="email"
          name="email"
          placeholder="Email Address"
          value={formData.email}
          onChange={handleChange}
          required
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
          required
        />

        <select name="role" value={formData.role} onChange={handleChange} required>
          <option value="admin">Admin</option>
          <option value="school principal">School Principal</option>
          <option value="secretary">Secretary</option>
          <option value="teacher">Teacher</option>
          <option value="director">Director</option>
          <option value="accounts office">Accounts Office</option>
          <option value="front manager">Front Manager</option>
          <option value="deputy principal">Deputy Principal</option>
          <option value="admissions officer">Admissions Officer</option>
          <option value="receptionist">Receptionist</option>
          <option value="parent">Parent</option>
        </select>

        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create User'}
        </button>
      </form>
    </div>
  );
};

export default AddUsers;
