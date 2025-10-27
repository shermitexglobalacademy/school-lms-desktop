// App.js
import React, { useEffect, useState } from 'react';
import './App.css';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './Login';
import AdminDashboard from './AdminDashboard';
import TeacherDashboard from './TeacherDashboard';
import SecretaryDashboard from './SecretaryDashboard';
import AccountsDashboard from './AccountsDashboard';
import FrontManagerDashboard from './FrontManagerDashboard';
import DirectorDashboard from './DirectorDashboard';
import AdmissionsDashboard from './AdmissionsDashboard';
import DeputyDashboard from './DeputyDashboard';
import PrincipalDashboard from './PrincipalDashboard';
import ParentsDashboard from './ParentsDashboard';

import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { syncOfflineData } from './offlineDB/db';

const db = getFirestore();
const auth = getAuth();

const MaintenanceScreen = () => (
  <div style={{ textAlign: 'center', marginTop: '15%', fontFamily: 'Arial' }}>
    <h1 style={{ fontSize: '3rem', color: '#555' }}>🔧 Maintenance Mode</h1>
    <p style={{ fontSize: '1.2rem', color: '#777' }}>
      Our system is currently undergoing maintenance.<br />
      Please check back later.
    </p>
  </div>
);

function App() {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // ✅ Maintenance & user role check
  useEffect(() => {
    const checkAccess = async () => {
      try {
        const settingsRef = doc(db, 'system', 'settings');
        const settingsSnap = await getDoc(settingsRef);
        const maintenance = settingsSnap.exists() && settingsSnap.data().maintenanceMode === true;

        onAuthStateChanged(auth, async (user) => {
          if (user) {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            const role = userDoc.exists() ? userDoc.data().role : '';
            setIsAdmin(role === 'Admin');
            setIsMaintenance(maintenance && role !== 'Admin');
          } else {
            setIsMaintenance(maintenance);
          }
          setLoading(false);
        });
      } catch (error) {
        console.error('Error checking maintenance mode or user role:', error);
        setLoading(false);
      }
    };

    checkAccess();
  }, []);

  // ✅ Online/offline detection & sync
  useEffect(() => {
    window.addEventListener('online', syncOfflineData);
    window.addEventListener('offline', () => console.log('Offline mode'));

    return () => {
      window.removeEventListener('online', syncOfflineData);
      window.removeEventListener('offline', () => console.log('Offline mode'));
    };
  }, []);

  if (loading) return null;
  if (isMaintenance) return <MaintenanceScreen />;

  return (
    <Router>
      <Routes>
        {/* Explicit /login route for Electron */}
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Login />} /> {/* fallback */}

        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/teacher-dashboard" element={<TeacherDashboard />} />
        <Route path="/secretary-dashboard" element={<SecretaryDashboard />} />
        <Route path="/accounts-dashboard" element={<AccountsDashboard />} />
        <Route path="/frontmanager-dashboard" element={<FrontManagerDashboard />} />
        <Route path="/director-dashboard" element={<DirectorDashboard />} />
        <Route path="/admissions-dashboard" element={<AdmissionsDashboard />} />
        <Route path="/deputy-dashboard" element={<DeputyDashboard />} />
        <Route path="/principal-dashboard" element={<PrincipalDashboard />} />
        <Route path="/parents-dashboard" element={<ParentsDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
