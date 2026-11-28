import type { SQLiteDatabase } from 'expo-sqlite';

import { AppError } from '../lib/errors';
import { hashPassword, verifyPassword } from '../lib/password';
import {
  normalizePhone,
  validateConfirmPassword,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../lib/validation';
import type { Customer, Employee } from '../types';
import { getEmployeeAccessCode } from './settings';

interface CustomerRow {
  id: number;
  full_name: string;
  phone: string;
  password_hash: string;
  created_at: number;
}

interface EmployeeRow extends CustomerRow {
  role: string;
}

const toCustomer = (r: CustomerRow): Customer => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  createdAt: r.created_at,
});

const toEmployee = (r: EmployeeRow): Employee => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  role: r.role,
  createdAt: r.created_at,
});

export interface RegisterInput {
  fullName: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

/** Same checks the forms run, repeated here so the database never stores bad data. */
function assertValidRegistration(input: RegisterInput): void {
  const problem =
    validateFullName(input.fullName) ??
    validatePhone(input.phone) ??
    validatePassword(input.password) ??
    validateConfirmPassword(input.password, input.confirmPassword);
  if (problem) throw new AppError(problem);
}

const LOGIN_FAILED = 'Phone number or password is incorrect.';

// ---------------------------------------------------------------- customers

export async function registerCustomer(db: SQLiteDatabase, input: RegisterInput): Promise<Customer> {
  assertValidRegistration(input);
  const phone = normalizePhone(input.phone);

  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM customers WHERE phone = ?', phone);
  if (existing) throw new AppError('An account with this phone number already exists. Please log in instead.');

  const passwordHash = await hashPassword(input.password);
  const now = Date.now();
  const result = await db.runAsync(
    'INSERT INTO customers (full_name, phone, password_hash, created_at) VALUES (?, ?, ?, ?)',
    input.fullName.trim().replace(/\s+/g, ' '),
    phone,
    passwordHash,
    now,
  );
  const customer = await getCustomerById(db, result.lastInsertRowId);
  if (!customer) throw new AppError('Could not create the account. Please try again.');
  return customer;
}

export async function loginCustomer(db: SQLiteDatabase, phoneInput: string, password: string): Promise<Customer> {
  const phoneError = validatePhone(phoneInput);
  if (phoneError) throw new AppError(phoneError);
  if (!password) throw new AppError('Password is required.');

  const row = await db.getFirstAsync<CustomerRow>('SELECT * FROM customers WHERE phone = ?', normalizePhone(phoneInput));
  if (!row) throw new AppError(LOGIN_FAILED);
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) throw new AppError(LOGIN_FAILED);
  return toCustomer(row);
}

export async function getCustomerById(db: SQLiteDatabase, id: number): Promise<Customer | null> {
  const row = await db.getFirstAsync<CustomerRow>('SELECT * FROM customers WHERE id = ?', id);
  return row ? toCustomer(row) : null;
}

// ---------------------------------------------------------------- employees

export interface EmployeeRegisterInput extends RegisterInput {
  accessCode: string;
}

export async function registerEmployee(db: SQLiteDatabase, input: EmployeeRegisterInput): Promise<Employee> {
  assertValidRegistration(input);
  if (!input.accessCode.trim()) throw new AppError('Employee access code is required.');

  const expectedCode = await getEmployeeAccessCode(db);
  // Not case-sensitive, so "pizza-staff-2026" also works.
  if (input.accessCode.trim().toUpperCase() !== expectedCode.trim().toUpperCase()) {
    throw new AppError('The employee access code is not correct. Ask your manager for the current code.');
  }

  const phone = normalizePhone(input.phone);
  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM employees WHERE phone = ?', phone);
  if (existing) throw new AppError('An employee with this phone number is already registered.');

  const passwordHash = await hashPassword(input.password);
  const result = await db.runAsync(
    'INSERT INTO employees (full_name, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    input.fullName.trim().replace(/\s+/g, ' '),
    phone,
    passwordHash,
    'Staff',
    Date.now(),
  );
  const employee = await getEmployeeById(db, result.lastInsertRowId);
  if (!employee) throw new AppError('Could not create the employee account. Please try again.');
  return employee;
}

export async function loginEmployee(db: SQLiteDatabase, phoneInput: string, password: string): Promise<Employee> {
  const phoneError = validatePhone(phoneInput);
  if (phoneError) throw new AppError(phoneError);
  if (!password) throw new AppError('Password is required.');

  const row = await db.getFirstAsync<EmployeeRow>('SELECT * FROM employees WHERE phone = ?', normalizePhone(phoneInput));
  if (!row) throw new AppError(LOGIN_FAILED);
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) throw new AppError(LOGIN_FAILED);
  return toEmployee(row);
}

export async function getEmployeeById(db: SQLiteDatabase, id: number): Promise<Employee | null> {
  const row = await db.getFirstAsync<EmployeeRow>('SELECT * FROM employees WHERE id = ?', id);
  return row ? toEmployee(row) : null;
}

// ---------------------------------------------------------------- session

/** Only one person is logged in on the device at a time (row id = 1). */
export async function saveSession(db: SQLiteDatabase, role: 'customer' | 'employee', userId: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO app_session (id, role, user_id, logged_in_at) VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET role = excluded.role, user_id = excluded.user_id, logged_in_at = excluded.logged_in_at`,
    role,
    userId,
    Date.now(),
  );
}

export async function getSavedSession(
  db: SQLiteDatabase,
): Promise<{ role: 'customer'; customer: Customer } | { role: 'employee'; employee: Employee } | null> {
  const row = await db.getFirstAsync<{ role: 'customer' | 'employee'; user_id: number }>(
    'SELECT role, user_id FROM app_session WHERE id = 1',
  );
  if (!row) return null;
  if (row.role === 'customer') {
    const customer = await getCustomerById(db, row.user_id);
    return customer ? { role: 'customer', customer } : null;
  }
  const employee = await getEmployeeById(db, row.user_id);
  return employee ? { role: 'employee', employee } : null;
}

export async function clearSession(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM app_session WHERE id = 1');
}
