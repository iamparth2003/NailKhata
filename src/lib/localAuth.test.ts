import { describe, expect, it } from 'vitest';
import { normalizeMobileNumber, signInWithMobilePassword } from './localAuth';

describe('mobile number authentication', () => {
  it('normalizes 10-digit and +91 mobile formats', () => {
    expect(normalizeMobileNumber('9328071567')).toBe('9328071567');
    expect(normalizeMobileNumber('+91 93280 71567')).toBe('9328071567');
    expect(normalizeMobileNumber('09328071567')).toBe('9328071567');
  });

  it('authenticates configured owner mobile and password', () => {
    const jenil = signInWithMobilePassword('9328071567', 'jenil');
    expect(jenil).not.toBeNull();
    expect(jenil?.mobile).toBe('9328071567');
    expect(jenil?.role).toBe('OWNER');

    const parth = signInWithMobilePassword('9328830394', 'parth');
    expect(parth).not.toBeNull();
    expect(parth?.mobile).toBe('9328830394');
    expect(parth?.role).toBe('OWNER');
  });

  it('rejects wrong password or unknown mobile number', () => {
    expect(signInWithMobilePassword('9328071567', 'wrong')).toBeNull();
    expect(signInWithMobilePassword('9999999999', 'jenil')).toBeNull();
  });
});
