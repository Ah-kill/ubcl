import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// Initialize Firebase Admin SDK (only once)
if (getApps().length === 0) {
  const serviceAccountPath = join(process.cwd(), 'service-account.json');

  if (existsSync(serviceAccountPath)) {
    // Local dev: use service account file
    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    initializeApp({ credential: cert(serviceAccount) });
  } else {
    // Firebase Hosting / Cloud Functions: auto-initializes with project defaults
    initializeApp();
  }
}

const adminAuth = getAuth();

/**
 * Verify a Firebase ID token and return the decoded claims.
 * @param {string} idToken - Firebase ID token from client
 * @returns {Promise<{uid: string, phone_number: string}>}
 */
export async function verifyIdToken(idToken) {
  return adminAuth.verifyIdToken(idToken);
}
