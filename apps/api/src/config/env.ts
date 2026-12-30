import { z } from "zod";

const optionalStr = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());
const boolStr = z.preprocess((v) => v === "true" || v === "1", z.boolean());

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().default(4000),
    CLIENT_URL: z.url().default("http://localhost:3000"),
    /** Public base URL of this API (used to build image URLs for the local upload driver). */
    PUBLIC_API_URL: z.url().default("http://localhost:4000"),
    DATABASE_URL: z.string().startsWith("mysql://", "DATABASE_URL must start with mysql://"),
    DB_CONNECTION_LIMIT: z.coerce.number().int().min(1).default(10),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL_MIN: z.coerce.number().int().default(15),
    /**
     * Everyone is logged out this many minutes after logging in, however active they are.
     * Default: 60 in production; a year in development, so testing isn't interrupted.
     */
    SESSION_TTL_MIN: z.preprocess(
      (v) => (v === undefined || v === "" ? (process.env.NODE_ENV === "production" ? 60 : 365 * 24 * 60) : v),
      z.coerce.number().int().min(1),
    ),
    /**
     * Keep people signed in after they close the browser ("remember me", up to SESSION_TTL_MIN).
     * Off by default: the login cookies are browser-session cookies and disappear when the browser closes.
     */
    REMEMBER_LOGIN: boolStr.default(false),
    /** Optional cookie domain, e.g. ".bachelornest.com" when web and API are on different subdomains. */
    COOKIE_DOMAIN: optionalStr,

    /** "console" prints OTPs to the server log (development). "bulksmsbd" sends real SMS. */
    SMS_PROVIDER: z.enum(["console", "bulksmsbd"]).default("console"),
    SMS_API_KEY: optionalStr,
    SMS_SENDER_ID: optionalStr,
    /** Staging only: allow SMS_PROVIDER=console with NODE_ENV=production (codes appear in logs only). */
    ALLOW_CONSOLE_SMS: boolStr.default(false),

    /**
     * Where new photos are stored. "cloudinary" uploads to Cloudinary (only the link is saved in the database);
     * "local" saves to ./uploads (or UPLOAD_DIR). Defaults to cloudinary when its keys are set.
     */
    UPLOAD_DRIVER: z.preprocess(
      (v) => (v === undefined || v === "" ? (process.env.CLOUDINARY_CLOUD_NAME ? "cloudinary" : "local") : v),
      z.enum(["local", "cloudinary"]),
    ),
    UPLOAD_DIR: optionalStr,
    CLOUDINARY_CLOUD_NAME: optionalStr,
    CLOUDINARY_API_KEY: optionalStr,
    CLOUDINARY_API_SECRET: optionalStr,
    /** Top folder in your Cloudinary media library, so several environments can share one account. */
    CLOUDINARY_FOLDER: z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^[\w-]+(\/[\w-]+)*$/).default("bachelornest")),

    /**
     * Shared secret the Next.js server sends as "x-internal-key" so server-side
     * rendering isn't rate-limited as if every visitor were one IP. Same value in the web app.
     */
    INTERNAL_API_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(24).optional()),

    /**
     * Login limits (protect SMS credit and stop code and password guessing).
     * Off by default in development so you can log in as often as you like; on in production.
     */
    AUTH_LIMITS_ENABLED: z.preprocess(
      (v) => (v === undefined || v === "" ? process.env.NODE_ENV === "production" : v === "true" || v === "1"),
      z.boolean(),
    ),
    /** Max login requests (send + verify) per IP per hour. */
    AUTH_MAX_REQUESTS_PER_HOUR: z.coerce.number().int().min(1).default(30),
    /** Max codes sent to one phone number per hour. */
    OTP_MAX_PER_HOUR: z.coerce.number().int().min(1).default(5),
    /** Wrong guesses allowed per code before a new one is needed. */
    OTP_MAX_ATTEMPTS: z.coerce.number().int().min(1).default(5),

    /**
     * Google sign-in through Firebase: the Firebase project ID (e.g. "bachelornest-12345").
     * Only the ID is needed — sign-in tokens are checked against Google's public keys.
     */
    FIREBASE_PROJECT_ID: optionalStr,
    /** Phone + SMS code login. Defaults to on only while Firebase isn't set up (so development keeps working). */
    OTP_LOGIN_ENABLED: z.preprocess(
      (v) => (v === undefined || v === "" ? !process.env.FIREBASE_PROJECT_ID : v === "true" || v === "1"),
      z.boolean(),
    ),

    /** Error tracking. Leave empty to disable. */
    SENTRY_DSN: optionalStr,
  })
  .superRefine((e, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

    if (e.SMS_PROVIDER === "bulksmsbd") {
      if (!e.SMS_API_KEY) issue("SMS_API_KEY", "Required when SMS_PROVIDER=bulksmsbd");
      if (!e.SMS_SENDER_ID) issue("SMS_SENDER_ID", "Required when SMS_PROVIDER=bulksmsbd");
    }

    if (e.UPLOAD_DRIVER === "cloudinary") {
      for (const key of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"] as const) {
        if (!e[key]) issue(key, "Required when UPLOAD_DRIVER=cloudinary");
      }
    }

    if (e.NODE_ENV !== "production") return;

    // Production safety checks — refuse to start with development settings.
    for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"] as const) {
      if (/change-me/i.test(e[key])) issue(key, "Still the example value — generate a random secret");
    }
    if (e.JWT_ACCESS_SECRET === e.JWT_REFRESH_SECRET) issue("JWT_REFRESH_SECRET", "Must differ from JWT_ACCESS_SECRET");
    if (!e.FIREBASE_PROJECT_ID && !e.OTP_LOGIN_ENABLED) {
      issue("FIREBASE_PROJECT_ID", "Nobody can log in: set FIREBASE_PROJECT_ID (Google sign-in) or OTP_LOGIN_ENABLED=true");
    }
    if (e.OTP_LOGIN_ENABLED && e.SMS_PROVIDER === "console" && !e.ALLOW_CONSOLE_SMS) {
      issue("SMS_PROVIDER", "Users cannot log in without real SMS. Set SMS_PROVIDER=bulksmsbd (or ALLOW_CONSOLE_SMS=true for a private staging server)");
    }
    for (const key of ["CLIENT_URL", "PUBLIC_API_URL"] as const) {
      const url = new URL(e[key]);
      if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) {
        issue(key, "Must use https:// in production (login cookies are Secure-only)");
      }
    }
    if (e.UPLOAD_DRIVER === "local") {
      issue("UPLOAD_DRIVER", "Production stores photos in Cloudinary: set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET");
    }
    if (!e.INTERNAL_API_KEY) issue("INTERNAL_API_KEY", "Required in production (also set it in the web app)");
    if (/^mysql:\/\/root(:|@)/.test(e.DATABASE_URL)) {
      issue("DATABASE_URL", "Do not use the MySQL root user in production — create a dedicated user");
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:\n", z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
