/**
 * Input validation helpers. Each validator returns an error message,
 * or null when the value is valid.
 */

/**
 * Cleans a phone number typed by the user:
 *  "+880 1712-345678" -> "01712345678"
 *  "8801712345678"   -> "01712345678"
 */
export function normalizePhone(input: string): string {
  let phone = input.replace(/[\s\-()]/g, '');
  if (phone.startsWith('+880')) phone = '0' + phone.slice(4);
  else if (phone.startsWith('880') && phone.length === 13) phone = '0' + phone.slice(3);
  return phone;
}

/** Bangladeshi mobile numbers: 11 digits starting with 013 to 019. */
export function validatePhone(input: string): string | null {
  const phone = normalizePhone(input);
  if (!phone) return 'Phone number is required.';
  if (!/^\d+$/.test(phone)) return 'Phone number can only contain digits.';
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return 'Enter a valid 11-digit mobile number, e.g. 01712345678.';
  }
  return null;
}

export function validateFullName(input: string): string | null {
  const name = input.trim();
  if (!name) return 'Full name is required.';
  if (name.length < 2) return 'Name must be at least 2 characters.';
  if (name.length > 60) return 'Name must be 60 characters or fewer.';
  // English letters, Bangla letters, spaces, dots, apostrophes and hyphens.
  if (!/^[A-Za-zঀ-৿ .'-]+$/.test(name)) {
    return 'Name can only contain letters, spaces, dots and hyphens.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 64) return 'Password must be 64 characters or fewer.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Use at least one letter and one number.';
  }
  return null;
}

export function validateConfirmPassword(password: string, confirm: string): string | null {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return null;
}

export function validateRequired(value: string, label: string): string | null {
  return value.trim() ? null : `${label} is required.`;
}

export function validateReviewComment(comment: string): string | null {
  const text = comment.trim();
  if (text.length < 5) return 'Please write at least a few words (5+ characters).';
  if (text.length > 500) return 'Reviews can be up to 500 characters.';
  return null;
}

export function validatePrice(raw: string): string | null {
  if (!raw.trim()) return 'Required';
  if (!/^\d+$/.test(raw.trim())) return 'Whole Taka only';
  const value = Number(raw);
  if (value < 50) return 'Min ৳50';
  if (value > 100000) return 'Too high';
  return null;
}

export function validateImageUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null; // optional
  if (!/^https:\/\/\S+$/i.test(url)) return 'Photo link must start with https://';
  return null;
}
