/**
 * Create an admin account, or give an existing (non-super-admin) account an admin password.
 * Admins sign in with phone + password at /admin/login (Google sign-in keeps working too).
 *   npm run make-admin -w @bachelornest/api -- 01712345678            ← random password, printed once
 *   npm run make-admin -w @bachelornest/api -- 01712345678 "MyPass123!" "Admin name"
 * Running it again for the same phone resets the password and logs out every session.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { bdPhoneSchema } from "@bachelornest/shared";
import { createPrismaClient } from "../src/config/db.js";
import { hashPassword } from "../src/lib/password.js";

const phone = bdPhoneSchema.parse(process.argv[2] ?? "");
const password = process.argv[3] || randomBytes(12).toString("base64url");
const name = process.argv[4] || "Admin";
if (password.length < 10) {
  console.error("Use a password of at least 10 characters.");
  process.exit(1);
}

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const existing = await prisma.user.findUnique({ where: { phone }, select: { role: true } });
if (existing?.role === "SUPER_ADMIN") {
  console.error("That phone belongs to the super admin. Pick another number.");
  process.exit(1);
}
const passwordHash = await hashPassword(password);

const user = await prisma.user.upsert({
  where: { phone },
  update: { role: "ADMIN", passwordHash, isBanned: false },
  create: { phone, name, role: "ADMIN", passwordHash, isPhoneVerified: true },
  select: { id: true, name: true },
});
await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });

console.log("✔ Admin ready");
console.log(`  Login page: /admin/login`);
console.log(`  Name:       ${user.name}`);
console.log(`  Phone:      ${phone}`);
console.log(`  Password:   ${password}`);
await prisma.$disconnect();
