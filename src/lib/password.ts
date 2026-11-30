import bcrypt from 'bcryptjs';

import { BCRYPT_ROUNDS } from '../config';

/**
 * Passwords are never stored as plain text. We store a salted bcrypt hash.
 * The async versions are used so the UI can keep showing a spinner.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
