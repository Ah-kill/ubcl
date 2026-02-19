import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// NOTE: Use getApps()[0] instead of getApp() — getApp() throws in Firebase Cloud Functions.
// Initialize at module level and export auth directly (cached singleton).
function initFirebaseAdmin() {
  const apps = getApps();
  if (apps.length > 0) {
    return apps[0];
  }

  const serviceAccountPath = join(process.cwd(), 'service-account.json');

  if (existsSync(serviceAccountPath)) {
    // Local dev: read service account JSON file
    const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
    return initializeApp({ credential: cert(serviceAccount) });
  }

  // Cloud Functions: use Application Default Credentials (ADC is auto-set by CF)
  return initializeApp({ projectId: 'b2b-ordermate' });
}

// Initialize once at module load and cache the auth instance.
// Passing the app explicitly to getAuth avoids global registry lookup issues
// when firebase-admin/app and firebase-admin/auth are in different bundles.
const app = initFirebaseAdmin();
const adminAuth = getAuth(app);

export async function verifyIdToken(idToken) {
  return adminAuth.verifyIdToken(idToken);
}
