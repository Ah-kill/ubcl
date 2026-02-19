import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// Initialize Firebase Admin SDK (only once)
// Use default admin import to avoid sub-path bundling issues in Next.js
// where firebase-admin/app and firebase-admin/auth end up in separate module
// registries, causing "default Firebase app does not exist" errors.
if (admin.apps.length === 0) {
  const serviceAccountPath = join(process.cwd(), 'service-account.json');

  if (existsSync(serviceAccountPath)) {
    // Local dev: use service account file
    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  } else {
    // Firebase Hosting / Cloud Functions: use Application Default Credentials
    admin.initializeApp();
  }
}

/**
 * Verify a Firebase ID token and return the decoded claims.
 * @param {string} idToken - Firebase ID token from client
 * @returns {Promise<{uid: string, phone_number: string}>}
 */
export async function verifyIdToken(idToken) {
  return admin.auth().verifyIdToken(idToken);
}
