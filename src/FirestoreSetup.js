// src/FirestoreSetup.js
import { collection, doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const createUser = async (uid, role) => {
  try {
    // Add a document with the user's role
    await setDoc(doc(db, 'users', uid), {
      role: role
    });
  } catch (error) {
    console.error("Error creating user:", error);
  }
};

export { createUser };
