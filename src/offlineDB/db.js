// src/offlineDB/db.js
import Dexie from 'dexie';
import { db } from '../firebase'; // adjust path to your firebase config if needed
import {
  collection,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';

// Initialize Dexie
export const offlineDB = new Dexie('OfflineDB');

offlineDB.version(1).stores({
  parentEnquiries: '++id, name, phone, timestamp, synced',
  payments: '++id, studentId, amount, timestamp, synced',
});

// Real sync function
export const syncOfflineData = async () => {
  console.log('Syncing offline data...');

  try {
    // 1️⃣ Sync Parent Enquiries
    const unsyncedEnquiries = await offlineDB.parentEnquiries.where('synced').equals(0).toArray();
    for (const enquiry of unsyncedEnquiries) {
      const { id, ...data } = enquiry; // remove Dexie auto ID
      await addDoc(collection(db, 'parentEnquiries'), {
        ...data,
        timestamp: serverTimestamp(),
      });
      // Mark as synced
      await offlineDB.parentEnquiries.update(id, { synced: 1 });
    }

    // 2️⃣ Sync Payments
    const unsyncedPayments = await offlineDB.payments.where('synced').equals(0).toArray();
    for (const payment of unsyncedPayments) {
      const { id, ...data } = payment;
      await addDoc(collection(db, 'payments'), {
        ...data,
        timestamp: serverTimestamp(),
      });
      await offlineDB.payments.update(id, { synced: 1 });
    }

    console.log('Offline data synced successfully!');
  } catch (error) {
    console.error('Error syncing offline data:', error);
  }
};
