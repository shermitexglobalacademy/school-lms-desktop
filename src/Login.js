import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from './firebase';
import { useNavigate } from 'react-router-dom';
import emailIcon from './images/user.png';
import passwordIcon from './images/password.png';
import shermitexLogo from './images/shermitex_global.jpg';
import './Login.css';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

const db = getFirestore();

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const navigate = useNavigate();

  const fetchUserRole = async (uid) => {
    const userDocRef = doc(db, 'users', uid);
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
      return userDoc.data().role;
    } else {
      setError('User role not found');
      return null;
    }
  };

  const fetchEmailFromUsername = async (usernameInput) => {
    console.log('Looking for username:', usernameInput);
    const usernameDocRef = doc(db, 'usernames', usernameInput);
    const usernameDoc = await getDoc(usernameDocRef);
    if (usernameDoc.exists()) {
      const email = usernameDoc.data().email;
      console.log('Found email:', email);
      return email;
    } else {
      console.error('Username not found in Firestore');
      throw new Error('Username not found');
    }
  };

  const handleLogin = async () => {
    setError('');
    setLoading(true);
  
    try {
      const trimmedInput = username.trim(); // This can now be username or email
      const trimmedPassword = password.trim();
  
      let emailToUse = '';
  
      // Simple regex to check if input is an email
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedInput);
  
      if (isEmail) {
        emailToUse = trimmedInput;
      } else {
        // Treat it as a username and fetch the email
        emailToUse = await fetchEmailFromUsername(trimmedInput);
      }
  
      const userCredential = await signInWithEmailAndPassword(auth, emailToUse, trimmedPassword);
      const user = userCredential.user;
  
      const role = await fetchUserRole(user.uid);
  
      if (role) {
        switch (role) {
          case 'admin': navigate('/admin-dashboard', { replace: true }); break;
          case 'teacher': navigate('/teacher-dashboard', { replace: true }); break;
          case 'secretary':
          case 'receptionist': navigate('/secretary-dashboard', { replace: true }); break;
          case 'accounts office': navigate('/accounts-dashboard', { replace: true }); break;
          case 'front manager': navigate('/frontmanager-dashboard', { replace: true }); break;
          case 'director': navigate('/director-dashboard', { replace: true }); break;
          case 'admissions officer': navigate('/admissions-dashboard', { replace: true }); break;
          case 'deputy principal': navigate('/deputy-dashboard', { replace: true }); break;
          case 'school principal': navigate('/principal-dashboard', { replace: true }); break;
          case 'parent': navigate('/parents-dashboard', { replace: true }); break;
          default: setError('User role not recognized.'); break; 
        }
      } else {
        setError('Could not fetch role');
      }
  
    } catch (err) {
      console.error('Login failed:', err);
      if (err.message === 'Username not found') {
        setError('Username not found');
      } else if (err.code === 'auth/wrong-password') {
        setError('Invalid password');
      } else if (err.code === 'auth/user-not-found') {
        setError('User not found');
      } else {
        setError('Login failed. Please try again.');
      }
    }
  
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    setError('');
    if (!resetEmail) {
      setError('Please enter your email');
      return;
    }

    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setError('Password reset link has been sent to your email');
    } catch (err) {
      console.error('Error sending reset email', err);
      setError('Failed to send reset email. Please check the email entered');
    }
  };

  return (
    <div className="Login">
      <div className="Login-container">
        <header className="App-header">
          <img src={shermitexLogo} className="App-logo" alt="Shermitex Logo" />
          <h2 className="welcome-heading blinking-heading">SHERMITEX GLOBAL ACADEMY</h2>
        </header>

        <div>
          {!forgotPassword ? (
            <>
              <h4>Login</h4>
              <div className="input-container">
                <img src={emailIcon} alt="username icon" className="input-icon" />
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="input-container">
                <img src={passwordIcon} alt="password icon" className="input-icon" />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button onClick={handleLogin} disabled={loading}>
                {loading ? 'Logging In...' : 'Login'}
              </button>

              {error && <p style={{ color: 'red' }}>{error}</p>}

              <p
                className="forgot-password-link"
                onClick={() => setForgotPassword(true)}
              >
                Forgot password?
              </p>
            </>
          ) : (
            <>
              <h4>Reset Password</h4>
              <div className="input-container">
                <img src={emailIcon} alt="email icon" className="input-icon" />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
              </div>
              <button onClick={handleForgotPassword} disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>

              {error && <p style={{ color: 'red' }}>{error}</p>}

              <p
                className="forgot-password-link"
                onClick={() => setForgotPassword(false)}
              >
                Back to Login
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
