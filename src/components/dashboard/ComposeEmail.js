import React, { useState } from 'react';
import '../dashboardCSS/ComposeEmail.css';
import Swal from 'sweetalert2';

const ComposeEmail = () => {
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState(null);

  const getEmailsFromCollection = async (group) => {
    try {
      const response = await fetch(`/php-backend/get-emails.php?group=${group}`);
      const data = await response.json();
      return Array.isArray(data.emails) ? data.emails : [];
    } catch (error) {
      console.error('Error fetching group emails:', error);
      return [];
    }
  };

  const handleSend = async () => {
    if (!subject || !body) {
      Swal.fire('Missing Info', 'Please fill in subject and body.', 'warning');
      return;
    }

    let recipients = [];
    const toLower = to.toLowerCase().trim();

    if (toLower === 'all teachers') {
      recipients = await getEmailsFromCollection('teachers');
    } else if (toLower === 'all employees') {
      recipients = await getEmailsFromCollection('employees');
    } else if (toLower === 'all parents') {
      recipients = await getEmailsFromCollection('parents');
    } else {
      recipients = to
        .split(',')
        .map(email => email.trim())
        .filter(email => email);
    }

    if (recipients.length === 0) {
      Swal.fire('No Recipients', 'No valid email addresses found.', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('to', JSON.stringify(recipients));
    formData.append('subject', subject);
    formData.append('body', body);
    if (attachment) {
      formData.append('attachment', attachment);
    }

    try {
      const response = await fetch('/php-backend/send-email.php', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        Swal.fire('✅ Sent!', 'Email was sent successfully.', 'success');
        setTo('');
        setSubject('');
        setBody('');
        setAttachment(null);
      } else {
        Swal.fire('🚫 Error', result.error || 'Failed to send email.', 'error');
      }
    } catch (error) {
      console.error('Email send error:', error);
      Swal.fire('❌ Server Error', 'Could not reach the email server.', 'error');
    }
  };

  return (
    <div className="compose-email-container">
      <h2>📧 Compose Email</h2>
      <div className="form-group">
        <label>To:</label>
        <input
          type="text"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="Enter comma-separated emails or 'All Teachers', 'All Employees', 'All Parents'"
        />
      </div>

      <div className="form-group">
        <label>Subject:</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Enter subject"
        />
      </div>

      <div className="form-group">
        <label>Message:</label>
        <textarea
          rows="10"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Type your message here..."
        ></textarea>
      </div>

      <div className="form-group">
        <label>Attachment:</label>
        <input type="file" onChange={(e) => setAttachment(e.target.files[0])} />
      </div>

      <button className="send-button" onClick={handleSend}>
        Send Email
      </button>
    </div>
  );
};

export default ComposeEmail;
