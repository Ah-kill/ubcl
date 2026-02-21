// lib/firebase.js - Firebase Configuration (Client SDK)

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAIrV7Gj5QFuUNTksOx3E9vsFDmB0dAFgw",
  authDomain: "b2b-ordermate.firebaseapp.com",
  projectId: "b2b-ordermate",
  storageBucket: "b2b-ordermate.firebasestorage.app",
  messagingSenderId: "604789417515",
  appId: "1:604789417515:web:c7afe6a25c9f4b20f76c6e",
  measurementId: "G-76VG2XCDBG"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
