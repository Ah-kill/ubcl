// lib/firebase.js - Firebase Configuration
// Your Firebase project: b2b-ordermate

import { initializeApp, getApps } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase configuration (already configured!)
const firebaseConfig = {
  apiKey: "AIzaSyAIrV7Gj5QFuUNTksOx3E9vsFDmB0dAFgw",
  authDomain: "b2b-ordermate.firebaseapp.com",
  projectId: "b2b-ordermate",
  storageBucket: "b2b-ordermate.firebasestorage.app",
  messagingSenderId: "604789417515",
  appId: "1:604789417515:web:c7afe6a25c9f4b20f76c6e",
  measurementId: "G-76VG2XCDBG"
};

// Initialize Firebase (only once to prevent errors)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

// Export everything your app needs
export { app, auth, db, RecaptchaVerifier, signInWithPhoneNumber };
