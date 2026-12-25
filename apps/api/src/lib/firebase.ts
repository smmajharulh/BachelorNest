import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

/** Google's public keys for Firebase ID tokens (cached and refreshed by jose). */
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export interface GoogleIdentity {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
}

/**
 * Checks a Firebase ID token the browser got from "Continue with Google".
 * Same checks as firebase-admin's verifyIdToken, without needing a service-account key.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const projectId = env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new ApiError(503, "Google sign-in isn't set up yet.", "SERVICE_UNAVAILABLE");

  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, JWKS, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    }));
  } catch {
    throw ApiError.unauthorized("Google sign-in failed or expired. Please try again.");
  }

  const firebase = payload.firebase as { sign_in_provider?: string } | undefined;
  const authTime = typeof payload.auth_time === "number" ? payload.auth_time : 0;
  if (
    !payload.sub ||
    firebase?.sign_in_provider !== "google.com" ||
    typeof payload.email !== "string" ||
    payload.email_verified !== true ||
    authTime * 1000 > Date.now() + 60_000
  ) {
    throw ApiError.unauthorized("Please sign in with a verified Google account.");
  }

  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    name: typeof payload.name === "string" ? payload.name : null,
    picture: typeof payload.picture === "string" ? payload.picture : null,
  };
}
