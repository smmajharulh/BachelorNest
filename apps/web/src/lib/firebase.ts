"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut } from "firebase/auth";

/** Public web config from the Firebase console (safe to ship to the browser). */
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

function app(): FirebaseApp {
  return getApps()[0] ?? initializeApp(config);
}

/**
 * Opens Google's account picker and returns a Firebase ID token for our API.
 * Returns null if the person closed the popup. Firebase's own session is dropped right
 * away — BachelorNest keeps its own login cookies.
 */
export async function getGoogleIdToken(): Promise<string | null> {
  const auth = getAuth(app());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const cred = await signInWithPopup(auth, provider);
    const token = await cred.user.getIdToken();
    await signOut(auth).catch(() => {});
    return token;
  } catch (e) {
    const code = (e as { code?: string }).code ?? "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
    if (code === "auth/popup-blocked") throw new Error("POPUP_BLOCKED");
    throw e;
  }
}
