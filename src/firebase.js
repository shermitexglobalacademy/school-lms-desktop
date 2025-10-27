// firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth'; // Import Firebase Authentication
import { getFirestore } from 'firebase/firestore'; // Import Firebase Firestore
// import { getAnalytics } from 'firebase/analytics'; // Import Firebase Analytics (optional)

const firebaseConfig = {
  apiKey: "AIzaSyApZXhtPDmHXyOT4OwHIHfoLY7z02JL0O0",
  authDomain: "primary-school-lms-c0ca7.firebaseapp.com",
  projectId: "primary-school-lms-c0ca7",
  storageBucket: "primary-school-lms-c0ca7.firebasestorage.app",
  messagingSenderId: "980693899609",
  appId: "1:980693899609:web:69fb9f87044d1e6804d448",
  measurementId: "G-CJSG4RDBE7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);  // Get the authentication instance
const db = getFirestore(app);  // Get the Firestore instance
// const analytics = getAnalytics(app);  // Initialize analytics (optional)

export { auth, db }; // Export the instances so they can be used in other files
