import React, { useState } from 'react';
import '../dashboardCSS/SecuritySettings.css';
import Swal from 'sweetalert2';
import { FaLock, FaKey, FaUserShield, FaSave } from 'react-icons/fa';

const SecuritySettings = () => {
  const [security, setSecurity] = useState({
    twoFactorAuth: false,
    lastPasswordChange: 'Not Applicable',
    recentLoginLocation: 'South Africa',
  });

  const handleToggle = (e) => {
    const { name, checked } = e.target;
    setSecurity((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleSave = async () => {
    const confirm = await Swal.fire({
      title: 'Apply Security Settings?',
      text: 'This will update security preferences.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, update',
    });

    if (confirm.isConfirmed) {
      Swal.fire('Updated!', 'Security settings saved.', 'success');
      // Later: send changes to Firestore or logActivity
    }
  };

  return (
    <div className="security-settings-wrapper">
      <div className="security-settings-container">
        <h2><FaUserShield className="label-icon" /> Security Settings</h2>

        <div className="security-group">
          <label><FaKey className="label-icon" /> Last Password Change</label>
          <input type="text" value={security.lastPasswordChange} disabled />
        </div>

        <div className="security-group toggle-group">
          <label><FaLock className="label-icon" /> 2FA Status</label>
          <label className="switch">
            <input
              type="checkbox"
              name="twoFactorAuth"
              checked={security.twoFactorAuth}
              onChange={handleToggle}
            />
            <span className="slider round"></span>
          </label>
        </div>

        <div className="security-group">
          <label>Recent Login Location</label>
          <input type="text" value={security.recentLoginLocation} disabled />
        </div>

        <button className="save-btn" onClick={handleSave}>
          <FaSave className="label-icon" /> Save Changes
        </button>
      </div>
    </div>
  );
};

export default SecuritySettings;
