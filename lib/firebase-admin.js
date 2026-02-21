// lib/firebase-admin.js - Firebase Admin SDK for Server-Side Auth

import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Initialize Firebase Admin SDK
 * IMPORTANT: For Firebase Functions (when deployed to Firebase Hosting),
 * use getApps()[0] instead of getApp() to avoid initialization errors
 */
function initializeFirebaseAdmin() {
  const firebaseAdminApps = getApps();

  // If already initialized, return existing app
  if (firebaseAdminApps.length > 0) {
    return firebaseAdminApps[0];
  }

  // Initialize new app
  // When deployed to Firebase Functions, Application Default Credentials (ADC) are auto-set
  // For local dev, you can either:
  // 1. Set GOOGLE_APPLICATION_CREDENTIALS env var pointing to service account JSON
  // 2. Or use firebase emulators which provide automatic credentials

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "b2b-ordermate";

  // Check if running in Firebase Functions (production)
  const isProduction = process.env.FUNCTION_NAME || process.env.K_SERVICE;

  if (isProduction) {
    // In Firebase Functions, use Application Default Credentials
    return initializeApp({
      projectId: projectId
    });
  } else {
    // In local dev, try to use service account if available
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (clientEmail && privateKey) {
      console.log('[Firebase Admin] Using service account from environment variables');
      return initializeApp({
        credential: cert({
          projectId: projectId,
          clientEmail: clientEmail,
          privateKey: privateKey
        }),
        projectId: projectId
      });
    }

    // Try to load from service account file
    try {
      const fs = require('fs');
      const path = require('path');
      const serviceAccountPath = path.join(process.cwd(), 'service-account.json');

      if (fs.existsSync(serviceAccountPath)) {
        console.log('[Firebase Admin] Using service account from file');
        const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
        return initializeApp({
          credential: cert(serviceAccount),
          projectId: projectId
        });
      }
    } catch (error) {
      console.warn('[Firebase Admin] Could not load service account file:', error.message);
    }

    // Fallback: Initialize without credentials
    console.warn('[Firebase Admin] No service account found - token verification will fail in local dev');
    console.warn('[Firebase Admin] Please create service-account.json or set environment variables');
    console.warn('[Firebase Admin] See DEPLOYMENT.md for instructions');

    return initializeApp({
      projectId: projectId
    });
  }
}

// Initialize Firebase Admin app
const firebaseAdmin = initializeFirebaseAdmin();

// Get Auth and Firestore instances from the initialized app
// CRITICAL: Pass the app instance explicitly to avoid "default app does not exist" errors
export const adminAuth = getAuth(firebaseAdmin);
export const adminDb = getFirestore(firebaseAdmin);

/**
 * Verify Firebase ID token
 * @param {string} idToken - Firebase ID token from client
 * @returns {Promise<Object>} Decoded token with uid, phone, etc.
 */
export async function verifyIdToken(idToken) {
  try {
    console.log('[verifyIdToken] Attempting to verify token...');
    console.log('[verifyIdToken] adminAuth available:', !!adminAuth);

    const decodedToken = await adminAuth.verifyIdToken(idToken);

    console.log('[verifyIdToken] Token verified successfully');
    return decodedToken;
  } catch (error) {
    console.error('[verifyIdToken] Verification failed:', {
      message: error.message,
      code: error.code,
      errorInfo: error.errorInfo
    });
    throw error; // Throw original error for better debugging
  }
}

/**
 * Create custom token for a user (fallback for dev/testing)
 * @param {string} uid - User ID
 * @returns {Promise<string>} Custom token
 */
export async function createCustomToken(uid) {
  try {
    const customToken = await adminAuth.createCustomToken(uid);
    return customToken;
  } catch (error) {
    console.error('Custom token creation failed:', error.message);
    throw new Error('Failed to create custom token');
  }
}
