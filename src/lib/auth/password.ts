import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;
const MAX_PASSWORD_BYTES = 72;

export function isPasswordWithinLimit(password: string): boolean {
  return Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES;
}

export async function hashPassword(password: string): Promise<string> {
  if (!isPasswordWithinLimit(password)) {
    throw new Error("Password cannot exceed 72 UTF-8 bytes.");
  }

  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  if (!isPasswordWithinLimit(password)) {
    return false;
  }

  return bcrypt.compare(password, hashedPassword);
}
