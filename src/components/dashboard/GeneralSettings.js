import React, { useState, useEffect, useMemo } from 'react';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Swal from 'sweetalert2';
import '../dashboardCSS/GeneralSettings.css';
import { logActivity } from './ActivityLog';
import {
  FaCogs,
  FaClock,
  FaLayerGroup,
  FaWrench,
  FaSave,
  FaUndo,
  FaCalendar,
  FaEnvelope,
} from 'react-icons/fa';

  const db = getFirestore();

  const GeneralSettings = () => {
    const defaultSettings = useMemo(() => ({
      systemName: 'Shermitex Global Academy',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Johannesburg',
      defaultGrade: '',
      maintenanceMode: false,
      academicYear: '',
      currentTerm: '',
      schoolEmail: '',
    }), []);

    const [settings, setSettings] = useState(defaultSettings);
    const [initialSettings, setInitialSettings] = useState(null);

    const gradeOptions = ['Grade R', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'];
    const timezoneOptions = ['Africa/Johannesburg', 'Africa/Nairobi', 'UTC', 'Europe/London', 'Asia/Dubai', 'America/New_York'];
    const termOptions = ['Term 1', 'Term 2', 'Term 3', 'Term 4'];

    useEffect(() => {
      const fetchSettings = async () => {
        try {
          const docRef = doc(db, 'system', 'settings');
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setSettings(docSnap.data());
            setInitialSettings(docSnap.data());
          } else {
            await setDoc(docRef, defaultSettings); // Use memoized defaultSettings
            setSettings(defaultSettings);
            setInitialSettings(defaultSettings);
          }
        } catch (error) {
          console.error('Error fetching settings:', error);
        }
      };

      fetchSettings();
    }, [defaultSettings]); // triggers when defaultSettings changes (never)

    const handleChange = (e) => {
      const { name, value, type, checked } = e.target;
      setSettings((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    };

    const handleSave = async () => {
      const confirm = await Swal.fire({
        title: 'Save Changes?',
        text: 'This will update the system settings.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, save',
      });

      if (!confirm.isConfirmed) return;

      try {
        const settingsRef = doc(db, 'system', 'settings');
        const oldSettingsSnap = await getDoc(settingsRef);
        const oldSettings = oldSettingsSnap.exists() ? oldSettingsSnap.data() : {};

        await setDoc(settingsRef, settings);
        setInitialSettings(settings);

        const auth = getAuth();
        const user = auth.currentUser;

        if (user) {
          const changedFields = {};
          const deletedFields = [];

          for (const key in oldSettings) {
            if (!(key in settings)) {
              deletedFields.push(key);
            } else if (oldSettings[key] !== settings[key]) {
              changedFields[key] = {
                old: oldSettings[key],
                new: settings[key],
              };
            }
          }

          for (const key in settings) {
            if (!(key in oldSettings)) {
              changedFields[key] = {
                old: null,
                new: settings[key],
              };
            }
          }

          await logActivity(user.uid, 'system', 'Updated system settings', {
            changedFields,
            deletedFields,
          });
        }

        Swal.fire('Saved!', 'Settings updated.', 'success');
      } catch (error) {
        console.error('Save error:', error);
        Swal.fire('Error', 'Failed to save settings.', 'error');
      }
    };

    const handleReset = async () => {
      const confirm = await Swal.fire({
        title: 'Reset to Default?',
        text: 'This will revert all fields to default values.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, reset',
      });

      if (!confirm.isConfirmed) return;

      setSettings(defaultSettings);
    };

    return (
      <div className="general-settings-wrapper">
        <div className="general-settings-container wide">
          <h2>⚙️ General Settings</h2>

          <div className="settings-group">
            <label><FaCogs className="label-icon" />System Name</label>
            <input type="text" name="systemName" value={settings.systemName} onChange={handleChange} />
          </div>

          <div className="settings-group">
            <label><FaClock className="label-icon" />Timezone</label>
            <select name="timezone" value={settings.timezone} onChange={handleChange}>
              <option value="">-- Select Timezone --</option>
              {timezoneOptions.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          <div className="settings-group">
            <label><FaLayerGroup className="label-icon" />Default Grade/Year</label>
            <select name="defaultGrade" value={settings.defaultGrade} onChange={handleChange}>
              <option value="">-- Select Grade --</option>
              {gradeOptions.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="settings-group">
            <label><FaCalendar className="label-icon" />Academic Year</label>
            <input type="text" name="academicYear" value={settings.academicYear} onChange={handleChange} placeholder="e.g., 2025" />
          </div>

          <div className="settings-group">
            <label><FaLayerGroup className="label-icon" />Current Term</label>
            <select name="currentTerm" value={settings.currentTerm} onChange={handleChange}>
              <option value="">-- Select Term --</option>
              {termOptions.map((term) => (
                <option key={term} value={term}>{term}</option>
              ))}
            </select>
          </div>

          <div className="settings-group">
            <label><FaEnvelope className="label-icon" />School Email</label>
            <input type="text" name="schoolEmail" value={settings.schoolEmail} onChange={handleChange} />
          </div>

          <div className="settings-group toggle-group">
            <label><FaWrench className="label-icon" />Maintenance Mode</label>
            <label className="switch">
              <input type="checkbox" name="maintenanceMode" checked={settings.maintenanceMode} onChange={handleChange} />
              <span className="slider round"></span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="save-btn" onClick={handleSave}>
              <FaSave className="label-icon" /> Save Changes
            </button>
            <button className="save-btn" onClick={handleReset}>
              <FaUndo className="label-icon" /> Reset to Default
            </button>
          </div>
        </div>

        {initialSettings && (
          <div className="settings-preview-card">
            <h3>📋 Current Settings</h3>
            <table className="settings-table">
              <tbody>
                <tr><td>System Name</td><td>{initialSettings.systemName}</td></tr>
                <tr><td>Timezone</td><td>{initialSettings.timezone}</td></tr>
                <tr><td>Default Grade</td><td>{initialSettings.defaultGrade}</td></tr>
                <tr><td>Academic Year</td><td>{initialSettings.academicYear}</td></tr>
                <tr><td>Current Term</td><td>{initialSettings.currentTerm}</td></tr>
                <tr><td>School Email</td><td>{initialSettings.schoolEmail}</td></tr>
                <tr><td>Maintenance Mode</td><td>{initialSettings.maintenanceMode ? 'Enabled' : 'Disabled'}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

export default GeneralSettings;
