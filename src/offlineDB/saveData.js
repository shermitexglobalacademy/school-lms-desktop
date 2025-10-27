// src/offlineDB/saveData.js
import { offlineDB } from './db';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';

const db = getFirestore();

export const saveData = async (table, data) => {
  try {
    if (navigator.onLine) {
      // Online: save directly to Firestore
      await addDoc(collection(db, table), { ...data, timestamp: serverTimestamp() });
      console.log(`Saved ${table} online`);
    } else {
      // Offline: save to Dexie
      await offlineDB[table].add({ ...data, timestamp: Date.now(), synced: 0 });
      console.log(`Saved ${table} offline`);
    }
  } catch (err) {
    console.error(`Error saving ${table}:`, err);
  }
};
