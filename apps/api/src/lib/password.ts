import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const KEY_LEN = 64;

/** "scrypt$<salt b64>$<hash b64>" — salted, slow hash for the super admin password. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LEN);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [algo, saltB64, hashB64] = (stored ?? "").split("$");
  if (algo !== "scrypt" || !saltB64 || !hashB64) {
    // Same work either way, so response time doesn't reveal whether the account exists.
    await scryptAsync(password, randomBytes(16), KEY_LEN);
    return false;
  }
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length);
  return timingSafeEqual(actual, expected);
}
