import * as Sentry from "@sentry/node";
import { env } from "../config/env.js";

/**
 * Error tracking. Does nothing unless SENTRY_DSN is set.
 * Only unexpected (500) errors are reported — validation/auth errors are normal traffic.
 */
export const sentryEnabled = Boolean(env.SENTRY_DSN);

if (sentryEnabled) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 0,
    beforeSend(event) {
      // Belt and braces: never ship cookies or auth headers.
      if (event.request) {
        delete event.request.cookies;
        if (event.request.headers) {
          delete event.request.headers.cookie;
          delete event.request.headers.authorization;
        }
      }
      return event;
    },
  });
}

export function reportError(err: unknown, context?: Record<string, unknown>) {
  if (!sentryEnabled) return;
  Sentry.captureException(err, context ? { extra: context } : undefined);
}

export async function flushErrors() {
  if (sentryEnabled) await Sentry.flush(2000);
}
