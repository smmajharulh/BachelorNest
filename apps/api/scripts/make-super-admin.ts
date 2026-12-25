/**
 * Create or reset the super admin account (password login at /super-admin/login).
 *   npm run make-super-admin -w @bachelornest/api -- 01712345678            ← random password, printed once
 *   npm run make-super-admin -w @bachelornest/api -- 01712345678 "MyPass123!"
 * Running it again for the same phone resets the password and logs out every session.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { bdPhoneSchema } from "@bachelornest/shared";
import { createPrismaClient } from "../src/config/db.js";
import { hashPassword } from "../src/lib/password.js";

const phone = bdPhoneSchema.parse(process.argv[2] ?? "");
const password = process.argv[3] ?? randomBytes(12).toString("base64url");
if (password.length < 10) {
  console.error("Use a password of at least 10 characters.");
  process.exit(1);
}

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const passwordHash = await hashPassword(password);

const user = await prisma.user.upsert({
  where: { phone },
  update: { role: "SUPER_ADMIN", passwordHash, isBanned: false },
  create: { phone, name: "Super Admin", role: "SUPER_ADMIN", passwordHash, isPhoneVerified: true },
  select: { id: true, name: true },
});
await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });

console.log("✔ Super admin ready");
console.log(`  Login page: /super-admin/login`);
console.log(`  Phone:      ${phone}`);
console.log(`  Password:   ${password}`);
await prisma.$disconnect();
