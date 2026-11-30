/**
 * An error whose message is safe and friendly enough to show to the user.
 * Database functions throw AppError for expected problems (wrong password,
 * duplicate phone number, ...). Anything else is treated as unexpected.
 */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

/** Turns any thrown value into a message we can show in an alert. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    // Helpful while developing: see the real error in the terminal.
    console.warn('[Pizza Place] Unexpected error:', error);
  }
  return 'Something went wrong. Please try again.';
}
