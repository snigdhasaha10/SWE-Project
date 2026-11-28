import { useSQLiteContext } from 'expo-sqlite';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { clearSession, getSavedSession, saveSession } from '../db/auth';
import type { Customer, Employee } from '../types';

export type Session = { role: 'customer'; customer: Customer } | { role: 'employee'; employee: Employee };

interface SessionValue {
  session: Session | null;
  /** true while we check the database for a saved login on app start */
  isRestoring: boolean;
  signInAsCustomer: (customer: Customer) => Promise<void>;
  signInAsEmployee: (employee: Employee) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

/**
 * Remembers who is logged in. The login is saved in SQLite (app_session table),
 * so closing and reopening the app keeps the user logged in until they log out.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [session, setSession] = useState<Session | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getSavedSession(db)
      .then((saved) => {
        if (!cancelled) setSession(saved);
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      })
      .finally(() => {
        if (!cancelled) setIsRestoring(false);
      });
    return () => {
      cancelled = true;
    };
  }, [db]);

  const signInAsCustomer = useCallback(
    async (customer: Customer) => {
      await saveSession(db, 'customer', customer.id);
      setSession({ role: 'customer', customer });
    },
    [db],
  );

  const signInAsEmployee = useCallback(
    async (employee: Employee) => {
      await saveSession(db, 'employee', employee.id);
      setSession({ role: 'employee', employee });
    },
    [db],
  );

  const signOut = useCallback(async () => {
    await clearSession(db);
    setSession(null);
  }, [db]);

  const value = useMemo(
    () => ({ session, isRestoring, signInAsCustomer, signInAsEmployee, signOut }),
    [session, isRestoring, signInAsCustomer, signInAsEmployee, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/**
 * The logged-in customer. Only use inside the customer area (its layout
 * redirects away when nobody is logged in). Keeps the last value during
 * the moment of logging out so screens do not flash or crash.
 */
export function useCustomer(): Customer {
  const { session } = useSession();
  const last = useRef<Customer | null>(null);
  if (session?.role === 'customer') last.current = session.customer;
  if (!last.current) throw new Error('useCustomer() was called outside the customer area');
  return last.current;
}

/** The logged-in employee (same idea as useCustomer). */
export function useEmployee(): Employee {
  const { session } = useSession();
  const last = useRef<Employee | null>(null);
  if (session?.role === 'employee') last.current = session.employee;
  if (!last.current) throw new Error('useEmployee() was called outside the employee area');
  return last.current;
}
