// Firestore adapter that mimics the MongoDB collection API used in route.js
// Provides: connectToDatabase(), getCollection(name)
// Collections support: findOne, find (with .sort/.limit/.toArray), insertOne, insertMany, updateOne, countDocuments

import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  getCountFromServer,
  writeBatch,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAIrV7Gj5QFuUNTksOx3E9vsFDmB0dAFgw",
  authDomain: "b2b-ordermate.firebaseapp.com",
  projectId: "b2b-ordermate",
  storageBucket: "b2b-ordermate.firebasestorage.app",
  messagingSenderId: "604789417515",
  appId: "1:604789417515:web:c7afe6a25c9f4b20f76c6e",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

// No-op — Firestore doesn't need an explicit connection
export async function connectToDatabase() {
  return true;
}

// Build a Firestore query from a plain filter object { field: value, ... }
function buildQuery(collRef, filter) {
  let q = query(collRef);
  for (const [key, value] of Object.entries(filter || {})) {
    if (value !== undefined) {
      q = query(q, where(key, '==', value));
    }
  }
  return q;
}

export function getCollection(name) {
  const collRef = collection(db, name);

  return {
    // Direct document read by Firestore document ID
    async getById(docId) {
      const snap = await getDoc(doc(db, name, docId));
      return snap.exists() ? snap.data() : null;
    },

    // Return the first matching document or null
    async findOne(filter) {
      const q = buildQuery(collRef, filter);
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      return snapshot.docs[0].data();
    },

    // Return a chainable builder: .sort({field: -1}).limit(n).toArray()
    find(filter) {
      let _sort = null;
      let _limit = null;

      const builder = {
        sort(sortObj) {
          _sort = sortObj;
          return builder;
        },
        limit(n) {
          _limit = n;
          return builder;
        },
        async toArray() {
          let q = buildQuery(collRef, filter);

          if (_sort) {
            for (const [key, dir] of Object.entries(_sort)) {
              q = query(q, orderBy(key, dir === -1 ? 'desc' : 'asc'));
            }
          }
          if (_limit) {
            q = query(q, limit(_limit));
          }

          const snapshot = await getDocs(q);
          return snapshot.docs.map(d => d.data());
        },
      };

      return builder;
    },

    // Insert one document — uses document.id as Firestore doc ID
    async insertOne(document) {
      const docId = document.id || doc(collRef).id;
      await setDoc(doc(db, name, docId), document);
      return { insertedId: docId };
    },

    // Insert multiple documents in a batch
    async insertMany(documents) {
      const batch = writeBatch(db);
      for (const document of documents) {
        const docId = document.id || doc(collRef).id;
        batch.set(doc(db, name, docId), document);
      }
      await batch.commit();
      return { insertedCount: documents.length };
    },

    // Update first matching document; supports { $set: {...} } or plain object
    // options.upsert: true creates the document if not found
    async updateOne(filter, update, options = {}) {
      const updateData = update.$set || update;

      const q = buildQuery(collRef, filter);
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        if (options.upsert) {
          const docId = updateData.id || doc(collRef).id;
          await setDoc(doc(db, name, docId), { ...filter, ...updateData });
        }
        return;
      }

      const docRef = snapshot.docs[0].ref;
      await updateDoc(docRef, updateData);
    },

    // Count documents matching filter
    async countDocuments(filter) {
      const q = buildQuery(collRef, filter);
      const snapshot = await getCountFromServer(q);
      return snapshot.data().count;
    },

    // Delete all documents matching filter (or all if no filter)
    async deleteMany(filter) {
      const q = buildQuery(collRef, filter);
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      return { deletedCount: snapshot.size };
    },
  };
}
