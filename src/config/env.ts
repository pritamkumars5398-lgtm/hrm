/**
 * Single place the app reads environment config. Everything is optional in
 * Phase 1 — when a value is absent the app falls back to its mock path, so the
 * prototype runs with no `.env` at all.
 *
 * Everything readable here is PUBLIC (it ships in the browser bundle). Secrets
 * live in hrm-backend/.env and are never imported by this file.
 *
 * Note there is deliberately no Cloudinary config: uploads go through our own
 * backend, which holds the credentials and signs the request. The browser never
 * talks to Cloudinary directly.
 */

const read = (value: string | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

const DEFAULT_PROD_API_URL = 'https://hrm-backend-kr37.onrender.com'
const DEFAULT_PROD_GOOGLE_CLIENT_ID =
  '140638703343-96l74do45jnq7p368c41bpklei1b81n9.apps.googleusercontent.com'

export const env = {
  googleClientId:
    read(import.meta.env.VITE_GOOGLE_CLIENT_ID) ??
    (import.meta.env.PROD ? DEFAULT_PROD_GOOGLE_CLIENT_ID : null),
  apiBaseUrl:
    read(import.meta.env.VITE_API_BASE_URL) ??
    (import.meta.env.PROD ? DEFAULT_PROD_API_URL : null),
  firebase: {
    apiKey: read(import.meta.env.VITE_FIREBASE_API_KEY),
    authDomain: read(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: read(import.meta.env.VITE_FIREBASE_PROJECT_ID),
    storageBucket: read(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: read(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
    appId: read(import.meta.env.VITE_FIREBASE_APP_ID),
    vapidKey: read(import.meta.env.VITE_FIREBASE_VAPID_KEY),
  },
}

/** True once a real Google client ID exists — until then, the simulated chooser runs. */
export const hasGoogleOAuth = env.googleClientId !== null

/** True once the NestJS backend is reachable — until then, services return mock data. */
export const hasBackend = env.apiBaseUrl !== null

/** True once every value push registration needs is present — until then, the
 *  app just never asks for notification permission (real in-app notifications
 *  still work regardless; this only gates the OS/browser push channel). */
export const hasPushNotifications =
  env.firebase.apiKey !== null &&
  env.firebase.projectId !== null &&
  env.firebase.messagingSenderId !== null &&
  env.firebase.appId !== null &&
  env.firebase.vapidKey !== null
