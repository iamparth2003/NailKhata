export interface LocalUserSession {
  mobile: string;
  role: 'OWNER';
  signedInAt: string;
}

const LOCAL_AUTH_STORAGE_KEY = 'nailkhata_local_session_v1';

interface LocalAccountRecord {
  mobile: string;
  password: string;
  role: 'OWNER';
}

const LOCAL_ACCOUNTS: LocalAccountRecord[] = [
  {
    mobile: '9328071567',
    password: 'jenil',
    role: 'OWNER',
  },
  {
    mobile: '9328830394',
    password: 'parth',
    role: 'OWNER',
  },
];

/** Normalizes a 10-digit Indian mobile number (strips spaces, dashes, +91/0 prefix). */
export function normalizeMobileNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function signInWithMobilePassword(
  mobileInput: string,
  passwordInput: string
): LocalUserSession | null {
  const normalizedMobile = normalizeMobileNumber(mobileInput);
  const matched = LOCAL_ACCOUNTS.find(
    (acc) => acc.mobile === normalizedMobile && acc.password === passwordInput
  );
  if (!matched) return null;

  const session: LocalUserSession = {
    mobile: matched.mobile,
    role: matched.role,
    signedInAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(
      LOCAL_AUTH_STORAGE_KEY,
      JSON.stringify(session)
    );
  }
  return session;
}

export function getStoredLocalSession(): LocalUserSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(LOCAL_AUTH_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as LocalUserSession;
    if (parsed && typeof parsed.mobile === 'string') {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

export function clearLocalSession(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(LOCAL_AUTH_STORAGE_KEY);
  }
}
