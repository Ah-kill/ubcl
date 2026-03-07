// lib/firebase.js - Firebase Configuration (Client SDK)

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDU7qTIW3oCKz5FXWEWt_rhgVpjHJEJytY",
  authDomain: "ubcl-app.firebaseapp.com",
  projectId: "ubcl-app",
  storageBucket: "ubcl-app.firebasestorage.app",
  messagingSenderId: "846091068950",
  appId: "1:846091068950:web:99b08c751db15cf7beb737",
  measurementId: "G-1S05VQG3TP"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
