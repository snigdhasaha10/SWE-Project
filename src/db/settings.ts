import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_DELIVERY_FEE, DEFAULT_EMPLOYEE_ACCESS_CODE } from '../config';
import { AppError } from '../lib/errors';

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function getEmployeeAccessCode(db: SQLiteDatabase): Promise<string> {
  return (await getSetting(db, 'employee_access_code')) ?? DEFAULT_EMPLOYEE_ACCESS_CODE;
}

export async function setEmployeeAccessCode(db: SQLiteDatabase, code: string): Promise<void> {
  const clean = code.trim();
  if (clean.length < 6) throw new AppError('The access code must be at least 6 characters.');
  if (clean.length > 32) throw new AppError('The access code must be 32 characters or fewer.');
  await setSetting(db, 'employee_access_code', clean);
}

export async function getDeliveryFee(db: SQLiteDatabase): Promise<number> {
  const raw = await getSetting(db, 'delivery_fee');
  const value = raw == null ? DEFAULT_DELIVERY_FEE : Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DELIVERY_FEE;
}

export async function setDeliveryFee(db: SQLiteDatabase, fee: number): Promise<void> {
  if (!Number.isInteger(fee) || fee < 0 || fee > 1000) {
    throw new AppError('Delivery fee must be a whole number between ৳0 and ৳1,000.');
  }
  await setSetting(db, 'delivery_fee', String(fee));
}
