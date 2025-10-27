import React, { useState, useEffect } from 'react';
import { getFirestore, doc, getDoc, collection, query, onSnapshot, updateDoc, 
  where, getDocs, deleteDoc, setDoc } from 'firebase/firestore';
import { getAuth, signOut, updatePassword, updateEmail } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { logActivity } from './ActivityLog';
import '../dashboardCSS/AdminProfile.css';
import {
  FaEnvelope, FaUserShield, FaClock, FaCalendarAlt,
  FaEdit, FaSignOutAlt
} from 'react-icons/fa';

const db = getFirestore();
const auth = getAuth();

const PrincipalProfile = () => {
  const navigate = useNavigate();
  const currentUser = auth.currentUser;
  const [principalData, setPrincipalData] = useState(null);
  const [username, setUsername] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', role: '', email: '', photoURL: '', password: '' });
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSessions: 'N/A',
    storageUsed: 'N/A'
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const fetchTotalUsers = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'users'));
        setStats(prev => ({
          ...prev,
          totalUsers: snapshot.size
        }));
      } catch (error) {
        console.error("Error fetching total users:", error);
      }
    };

    fetchTotalUsers();
  }, []);

  useEffect(() => {
    if (!currentUser?.uid) return;

    const fetchData = async () => {
      // Get the user data from 'users' collection
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setPrincipalData(data); // set first, will extend later with name & email
        setFormData({
          name: data.name || '',
          role: data.role || '',
          email: '', // will update below from 'usernames'
          photoURL: data.photoURL || '',
          password: '',
        });
      }

      // Now fetch matching email from 'usernames' collection
      const usernamesQuery = query(collection(db, 'usernames'));
      onSnapshot(usernamesQuery, (snapshot) => {
        snapshot.forEach((docSnap) => {
          const docData = docSnap.data();
          if (docData.email === currentUser.email) {
            const nameFromUsernames = docSnap.id;       // name is the document ID
            const emailFromUsernames = docData.email;   // email is a field

            setUsername(nameFromUsernames);             // save username

            // Set both name and email from usernames collection
            setPrincipalData((prev) => ({
              ...prev,
              name: nameFromUsernames,
              email: emailFromUsernames,
            }));

            setFormData((prev) => ({
              ...prev,
              name: nameFromUsernames,
              email: emailFromUsernames,
            }));
          }
        });
      });
    };

    fetchData();
  }, [currentUser?.uid, currentUser?.email]);

  useEffect(() => {
    const q = query(collection(db, 'principalStats'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs[0]?.data();
      if (data) setStats(data);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser?.uid) {
      logActivity(currentUser.uid, 'system', 'Viewed principal profile', { page: 'PrincipalProfile' });
    }
    setRecentActivities([
      { id: 1, action: 'Updated system settings', timestamp: new Date().toISOString() },
      { id: 2, action: 'Approved user registration', timestamp: new Date(Date.now() - 86400000).toISOString() },
    ]);
  }, [currentUser?.uid]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      Swal.fire('Logged Out', 'You have been logged out successfully', 'success');
      logActivity(currentUser?.uid, 'security', 'Principal logged out');
      navigate('/');
    } catch (error) {
      Swal.fire('Error', 'Failed to log out', 'error');
    }
  };

  const handleSaveProfile = async () => {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const usernamesRef = collection(db, 'usernames');

      // Get the current username from the usernames collection
      const usernameQuery = query(usernamesRef, where('email', '==', currentUser.email));
      const usernameSnapshot = await getDocs(usernameQuery);
      const username = !usernameSnapshot.empty ? usernameSnapshot.docs[0].id : null;

      // If the username has changed, check for conflicts
      if (username && username !== formData.name) {
        const newUsernameDoc = await getDoc(doc(usernamesRef, formData.name));
        if (newUsernameDoc.exists()) {
          return Swal.fire('Error', 'Username already in use', 'error');
        }

        // Delete the old username doc
        await deleteDoc(doc(usernamesRef, username));

        // Create a new one with the updated username
        await setDoc(doc(usernamesRef, formData.name), {
          email: formData.email,
        });

        // Update local state
        setUsername(formData.name);

        // Log username change
        logActivity(currentUser.uid, 'profile', `Changed username from ${username} to ${formData.name}`);
      }

      // 1. Update Firestore
      await updateDoc(userRef, {
        name: formData.name,
        role: formData.role,
        photoURL: formData.photoURL,
        email: formData.email,
      });

      // 2. Update Firebase Auth email (if changed)
      if (currentUser.email !== formData.email) {
        await updateEmail(currentUser, formData.email);
      }

      // 3. Update password (if provided)
      if (formData.password) {
        await updatePassword(currentUser, formData.password);
        logActivity(currentUser.uid, 'security', 'Password changed from PrincipalProfile');
      }

      // 4. Update local state
      setPrincipalData(formData);
      setIsEditing(false);

      Swal.fire('Updated!', 'Profile has been updated.', 'success');
      logActivity(currentUser.uid, 'profile', 'Updated principal profile details');
    } catch (error) {
      if (error.code === 'auth/requires-recent-login') {
        Swal.fire({
          title: 'Session Expired',
          text: 'Please log out and log back in to update your email or password.',
          icon: 'warning',
        });
      } else {
        Swal.fire('Error', error.message || 'Failed to update profile', 'error');
      }
    }
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'photoURL' && files.length > 0) {
      setFormData({ ...formData, photoURL: URL.createObjectURL(files[0]) });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return 'N/A';
    const date = new Date(dateValue);
    return isNaN(date) ? 'N/A' : date.toLocaleString();
  };

  if (!principalData) return <div>Loading...</div>;

  return (
    <div className="admin-profile-container">
      <h2 className="page-heading">Principal Profile</h2>

      <div className="profile-image-wrapper">
        {formData.photoURL ? (
          <img src={formData.photoURL} alt="Profile" className="profile-image" />
        ) : (
          <div className="profile-image-placeholder">No Image</div>
        )}
      </div>

      <div className="profile-card-modern">
        <h3 className="card-title">{username || principalData.name}</h3>

        {!isEditing ? (
          <div className="profile-details-table">
            <div className="profile-row">
              <span className="label"><FaEnvelope className="icon" /> Email:</span>
              <span className="value">{principalData.email}</span>
            </div>
            <div className="profile-row">
              <span className="label"><FaUserShield className="icon" /> Role:</span>
              <span className="value">{principalData.role}</span>
            </div>
            <div className="profile-row">
              <span className="label"><FaClock className="icon" /> Last Login:</span>
              <span className="value">{formatDate(principalData.lastLogin)}</span>
            </div>
            <div className="profile-row">
              <span className="label"><FaCalendarAlt className="icon" /> Member Since:</span>
              <span className="value">{formatDate(principalData.joinDate)}</span>
            </div>
          </div>
        ) : (
          <>
            <button onClick={() => setIsEditing(false)} className="back-btn" style={{ marginBottom: "15px" }}>
              ← Back to Profile
            </button>
            <form className="edit-profile-form">
              <div className="form-group">
                <label>Name:</label>
                <input name="name" value={formData.name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Role:</label>
                <input name="role" value={formData.role} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Email:</label>
                <input name="email" value={formData.email} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Password:</label>
                <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Enter new password" />
              </div>
              <div className="form-group">
                <label>Change Image:</label>
                <input type="file" name="photoURL" accept="image/*" onChange={handleChange} />
              </div>
            </form>
          </>
        )}

        <div className="profile-actions-modern space-between">
          {!isEditing ? (
            <button className="edit-btn" onClick={() => setIsEditing(true)}>
              <FaEdit className="btn-icon" /> Edit Profile
            </button>
          ) : (
            <button className="edit-btn" onClick={handleSaveProfile}>
              <FaEdit className="btn-icon" /> Save Changes
            </button>
          )}
          <div className="logout-btn" onClick={() => setShowLogoutConfirm(true)}>
            <FaSignOutAlt className="btn-icon" />
            <span>Logout</span>
          </div>
        </div>
      </div>

      {showLogoutConfirm && (
        <div className="logout-confirm-overlay">
          <div className="logout-confirm-box">
            <p>Are you sure you want to logout?</p>
            <div className="logout-actions">
              <button className="confirm-btn" onClick={handleLogout}>Yes</button>
              <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="stats-section">
        <h3>Quick Stats</h3>
        <div className="stats-grid">
          <div className="stat-card"><span className="stat-value">{stats.totalUsers}</span><span className="stat-label">Total Users</span></div>
          <div className="stat-card"><span className="stat-value">{stats.activeSessions}</span><span className="stat-label">Active Sessions</span></div>
          <div className="stat-card"><span className="stat-value">{stats.storageUsed}</span><span className="stat-label">Storage Used</span></div>
        </div>
      </div>

      {/* <div className="security-settings">
        <h3>Security Settings</h3>
        <ul>
          <li>🔒 Last Password Change: <strong>3 weeks ago</strong></li>
          <li>📱 2FA Status: <strong>Disabled</strong> <button className="small-btn">Enable</button></li>
          <li>🛡️ Recent Login Location: <strong>South Africa</strong></li>
        </ul>
      </div> */}

      {/* <div className="session-list">
        <h3>Active Sessions</h3>
        <ul>
          <li>Windows Chrome - <strong>Johannesburg</strong> — <span>Today at 9:04 AM</span> <button className="small-btn">Log Out</button></li>
        </ul>
      </div> */}

      {/* <div className="recent-activities">
        <h3>Recent Actions</h3>
        <ul>
          {recentActivities.map((activity) => (
            <li key={activity.id}>
              <span className="activity-action">{activity.action}</span>
              <span className="activity-time">{new Date(activity.timestamp).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div> */}
    </div>
  );
};

export default PrincipalProfile;
