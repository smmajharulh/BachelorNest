import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "./logger.js";

/** 01712345678 → 017****5678 for logs. */
const mask = (phone: string) => `${phone.slice(0, 3)}****${phone.slice(-4)}`;

/**
 * BulkSMSBD answers HTTP 200 even on failure; the real result is `response_code`.
 * 202 = accepted. Codes below are the ones worth explaining in the logs.
 * Verify against the current docs in your BulkSMSBD panel before launch.
 */
const BULKSMSBD_ERRORS: Record<number, string> = {
  1001: "Invalid number",
  1002: "Sender ID not correct or disabled",
  1003: "Required fields missing — contact BulkSMSBD",
  1005: "Internal error at BulkSMSBD",
  1006: "Balance validity not available",
  1007: "Insufficient balance — top up your BulkSMSBD account",
  1011: "User ID not found",
  1012: "Masking SMS must be sent in Bengali",
  1013: "Sender ID has no gateway for this API key",
  1014: "Sender type name not found",
  1015: "Sender ID has no valid gateway",
  1016: "Sender type name active price info not found",
  1017: "Sender type name price info not found",
  1018: "Account is disabled",
  1019: "Sender type price is disabled",
  1020: "Parent account not found",
  1021: "Parent active price not found",
  1031: "Account not verified — contact BulkSMSBD",
  1032: "Server IP not whitelisted — add it in the BulkSMSBD panel",
};

async function sendViaBulkSmsBd(phone: string, message: string) {
  // POST form body keeps the API key out of URLs and proxy logs.
  const body = new URLSearchParams({
    api_key: env.SMS_API_KEY!,
    type: "text",
    number: `88${phone}`,
    senderid: env.SMS_SENDER_ID!,
    message,
  });

  let res: Response;
  try {
    res = await fetch("https://bulksmsbd.net/api/smsapi", { method: "POST", body, signal: AbortSignal.timeout(10_000) });
  } catch (err) {
    logger.error({ err, phone: mask(phone) }, "SMS provider unreachable");
    throw ApiError.serviceUnavailable();
  }

  const data = (await res.json().catch(() => null)) as { response_code?: number; error_message?: string } | null;
  const code = Number(data?.response_code);
  if (res.ok && code === 202) {
    logger.info({ phone: mask(phone) }, "SMS sent");
    return;
  }

  logger.error(
    { phone: mask(phone), httpStatus: res.status, code, reason: BULKSMSBD_ERRORS[code] ?? data?.error_message },
    "SMS provider rejected message",
  );
  throw code === 1001 ? ApiError.badRequest("This mobile number cannot receive SMS.") : ApiError.serviceUnavailable();
}

/**
 * Sends an SMS. With SMS_PROVIDER=console (development) the message is only
 * logged, so you can read OTP codes from the API terminal.
 */
export async function sendSms(phone: string, message: string): Promise<void> {
  if (env.SMS_PROVIDER === "console") {
    logger.info({ phone }, `📱 SMS (not sent): ${message}`);
    return;
  }
  await sendViaBulkSmsBd(phone, message);
}
