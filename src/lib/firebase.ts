import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { apiUrl } from './api.ts';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);
export const logOut = () => signOut(auth);

export async function authFetch(
  input: string,
  init: RequestInit = {},
  options?: { adminSecret?: string; adminToken?: string } | string,
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const adminSecret = typeof options === 'string' ? options : options?.adminSecret;
  const adminToken = typeof options === 'string' ? undefined : options?.adminToken;
  const target = apiUrl(input);

  if (adminToken && adminToken.trim().length > 0) {
    headers.set('Authorization', `Bearer ${adminToken.trim()}`);
    return fetch(target, { ...init, headers });
  }

  if (adminSecret && adminSecret.trim().length > 0) {
    headers.set('X-Admin-Secret', adminSecret.trim());
    return fetch(target, { ...init, headers });
  }

  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to access the admin panel.');
  }
  const token = await user.getIdToken();
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(target, { ...init, headers });
}
