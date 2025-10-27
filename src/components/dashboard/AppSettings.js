import React, { useState, useMemo } from 'react';
import Swal from 'sweetalert2';
import '../dashboardCSS/GeneralSettings.css';
import {
  FaBell,
  FaPalette,
  FaUserShield,
  FaToggleOn,
  FaSave,
  FaUndo,
  FaLanguage,
  FaInfoCircle
} from 'react-icons/fa';

const AppSettings = () => {
  const defaultAppSettings = useMemo(() => ({
    theme: 'light',
    enableNotifications: true,
    notificationSound: 'chime',
    defaultLanguage: 'English',
    privacyMode: false,
    showTooltips: true,
    autosaveInterval: 5,
  }), []);

  const [appSettings, setAppSettings] = useState(defaultAppSettings);

  const themeOptions = ['light', 'dark', 'system'];
  const languageOptions = ['English', 'Afrikaans', 'Zulu', 'French', 'Arabic'];
  const soundOptions = ['chime', 'ding', 'pop', 'none'];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAppSettings((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = () => {
    Swal.fire({
      icon: 'warning',
      title: 'Permission Denied',
      text: 'You have no permission to save these changes. Please go to the General Settings page or ask admin for help.',
    });
  };

  const handleReset = () => {
    Swal.fire({
      icon: 'warning',
      title: 'Permission Denied',
      text: 'You have no permission to reset these settings. Please go to the General Settings page or ask admin for help.',
    });
  };

  return (
    <div className="general-settings-wrapper">
      <div className="general-settings-container wide">
        <h2>📱 App Settings</h2>

        <div className="settings-group">
          <label><FaPalette className="label-icon" /> Theme</label>
          <select name="theme" value={appSettings.theme} onChange={handleChange}>
            {themeOptions.map((t) => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </div>

        <div className="settings-group">
          <label><FaLanguage className="label-icon" /> Default Language</label>
          <select name="defaultLanguage" value={appSettings.defaultLanguage} onChange={handleChange}>
            {languageOptions.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>

        <div className="settings-group toggle-group">
          <label><FaBell className="label-icon" /> Enable Notifications</label>
          <label className="switch">
            <input type="checkbox" name="enableNotifications" checked={appSettings.enableNotifications} onChange={handleChange} />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="settings-group">
          <label><FaBell className="label-icon" /> Notification Sound</label>
          <select name="notificationSound" value={appSettings.notificationSound} onChange={handleChange}>
            {soundOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="settings-group toggle-group">
          <label><FaUserShield className="label-icon" /> Privacy Mode</label>
          <label className="switch">
            <input type="checkbox" name="privacyMode" checked={appSettings.privacyMode} onChange={handleChange} />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="settings-group toggle-group">
          <label><FaInfoCircle className="label-icon" /> Show Tooltips</label>
          <label className="switch">
            <input type="checkbox" name="showTooltips" checked={appSettings.showTooltips} onChange={handleChange} />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="settings-group">
          <label><FaToggleOn className="label-icon" /> Autosave Interval (minutes)</label>
          <input
            type="number"
            name="autosaveInterval"
            value={appSettings.autosaveInterval}
            onChange={handleChange}
            min={1}
            max={60}
          />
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

      <div className="settings-preview-card">
        <h3>📋 Preview App Settings</h3>
        <table className="settings-table">
          <tbody>
            <tr><td>Theme</td><td>{appSettings.theme}</td></tr>
            <tr><td>Language</td><td>{appSettings.defaultLanguage}</td></tr>
            <tr><td>Notifications</td><td>{appSettings.enableNotifications ? 'Enabled' : 'Disabled'}</td></tr>
            <tr><td>Notification Sound</td><td>{appSettings.notificationSound}</td></tr>
            <tr><td>Privacy Mode</td><td>{appSettings.privacyMode ? 'Enabled' : 'Disabled'}</td></tr>
            <tr><td>Show Tooltips</td><td>{appSettings.showTooltips ? 'Yes' : 'No'}</td></tr>
            <tr><td>Autosave Interval</td><td>{appSettings.autosaveInterval} min</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AppSettings;
