const ACTIVE_USER_KEY = 'pivot_user';
const LEGACY_USER_KEY = 'circuitverse_user';
const ACCOUNTS_STORAGE_KEY = 'pivot_accounts';
const GOOGLE_CLIENT_ID_KEY = 'pivot_google_client_id';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isValidEmail(email) {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function deriveNameFromEmail(email) {
  const localPart = normalizeEmail(email).split('@')[0] || 'Lab User';
  const words = localPart
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (words.length === 0) return 'Lab User';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function fnv1aHex(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function makeStableUserId(prefix, identifier) {
  const norm = String(identifier || '').trim().toLowerCase();
  const slug = norm.replace(/[^a-z0-9]/g, '_').replace(/^_+|_+$/g, '').slice(0, 18) || 'user';
  return `${prefix}_${slug}_${fnv1aHex(norm)}`;
}

function hashSecret(secret) {
  const input = `pivot_auth_v1:${String(secret || '')}`;
  return `${fnv1aHex(input)}_${fnv1aHex(input.split('').reverse().join(''))}`;
}

function sanitizePublicUser(record) {
  if (!record) return null;
  const { passwordHash: _passwordHash, ...publicFields } = record;
  return publicFields;
}

function isUnverifiedFakeGoogleRecord(record) {
  if (!record) return false;
  return String(record.method || '').includes('Google') && record.oauthVerified !== true;
}

export function getStoredAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};

    // Purge any legacy unverified Google accounts created without real OAuth
    let cleaned = false;
    for (const [key, acc] of Object.entries(parsed)) {
      if (isUnverifiedFakeGoogleRecord(acc)) {
        delete parsed[key];
        cleaned = true;
      }
    }
    if (cleaned) {
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return {};
  }
}

function saveStoredAccounts(accounts) {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch (err) {
    console.error('Failed to persist user accounts:', err);
  }
}

export function setActiveSessionUser(userObj) {
  const cleanUser = sanitizePublicUser(userObj);
  if (!cleanUser) return null;
  try {
    localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(cleanUser));
    localStorage.setItem(LEGACY_USER_KEY, JSON.stringify(cleanUser));
  } catch (err) {
    console.error('Failed to persist session user:', err);
  }
  return cleanUser;
}

export function getActiveSessionUser() {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed) return null;

    // Clear unverified Google accounts from previous builds so fake emails cannot remain signed in
    if (isUnverifiedFakeGoogleRecord(parsed)) {
      localStorage.removeItem(ACTIVE_USER_KEY);
      localStorage.removeItem(LEGACY_USER_KEY);
      getStoredAccounts();
      return null;
    }

    if (parsed.email || parsed.phone) {
      const accounts = getStoredAccounts();
      const normEmail = normalizeEmail(parsed.email);
      const normPhone = normalizePhone(parsed.phone);
      let changed = false;
      if (normEmail && !accounts[`email:${normEmail}`]) {
        accounts[`email:${normEmail}`] = { ...parsed, email: normEmail };
        changed = true;
      }
      if (normPhone.length >= 10 && !accounts[`phone:${normPhone}`]) {
        accounts[`phone:${normPhone}`] = { ...parsed, email: normEmail || parsed.email || '' };
        changed = true;
      }
      if (changed) saveStoredAccounts(accounts);
    }
    return parsed;
  } catch {
    return null;
  }
}

export function findAccountByEmail(email) {
  const norm = normalizeEmail(email);
  if (!norm) return null;
  const accounts = getStoredAccounts();
  return accounts[`email:${norm}`] || null;
}

export function findAccountByPhone(phone) {
  const norm = normalizePhone(phone);
  if (norm.length < 10) return null;
  const accounts = getStoredAccounts();
  return accounts[`phone:${norm}`] || null;
}

export function listGoogleAccounts() {
  const accounts = getStoredAccounts();
  const seen = new Set();
  return Object.values(accounts)
    .filter((acc) => {
      if (!acc || !acc.email || acc.oauthVerified !== true) return false;
      if (seen.has(acc.email)) return false;
      seen.add(acc.email);
      return true;
    })
    .sort((a, b) => (b.lastLoginAt || '').localeCompare(a.lastLoginAt || ''))
    .map(sanitizePublicUser);
}

/**
 * Creates or merges a user record cleanly without clobbering existing id, profile, or passwordHash.
 */
export function signInAndPersistAccount(profileInput) {
  const accounts = getStoredAccounts();
  const normEmail = normalizeEmail(profileInput.email);
  const normPhone = normalizePhone(profileInput.phone);

  const primaryKey = normEmail
    ? `email:${normEmail}`
    : normPhone.length >= 10
      ? `phone:${normPhone}`
      : null;

  const existing = (primaryKey && accounts[primaryKey]) ||
    (normPhone.length >= 10 && accounts[`phone:${normPhone}`]) ||
    null;

  const now = new Date().toISOString();
  const resolvedName =
    (profileInput.name && profileInput.name.trim()) ||
    existing?.name ||
    (normEmail ? deriveNameFromEmail(normEmail) : `Engineer ${normPhone.slice(-4)}`);

  const resolvedUsername =
    existing?.username ||
    resolvedName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') ||
    'user';

  const resolvedId =
    existing?.id ||
    profileInput.id ||
    (normEmail
      ? makeStableUserId('usr', normEmail)
      : makeStableUserId('usr_mob', normPhone));

  const oauthVerified = Boolean(existing?.oauthVerified || profileInput.oauthVerified);
  const isVerified = Boolean(oauthVerified || existing?.isVerified || profileInput.isVerified);

  const mergedRecord = {
    ...existing,
    ...profileInput,
    id: resolvedId,
    name: resolvedName,
    username: resolvedUsername,
    email: normEmail || existing?.email || '',
    phone: profileInput.phone || existing?.phone || '',
    avatar: profileInput.avatar !== undefined ? profileInput.avatar : (existing?.avatar || null),
    avatarType: profileInput.avatarType !== undefined ? profileInput.avatarType : (existing?.avatarType || 'none'),
    role: existing?.role || profileInput.role || 'Electronics Student',
    oauthVerified,
    googleLinked: oauthVerified,
    isVerified,
    createdAt: existing?.createdAt || now,
    lastLoginAt: now,
  };

  if (primaryKey) {
    accounts[primaryKey] = mergedRecord;
  }
  if (normEmail) {
    accounts[`email:${normEmail}`] = mergedRecord;
  }
  if (normPhone.length >= 10) {
    accounts[`phone:${normPhone}`] = mergedRecord;
  }

  saveStoredAccounts(accounts);
  return setActiveSessionUser(mergedRecord);
}

/**
 * Registers a local email or mobile account (never claims external email ownership verification without a backend).
 */
export function registerAccount({ name, emailOrPhone, password, role }) {
  const trimmedName = String(name || '').trim();
  const identifier = String(emailOrPhone || '').trim();
  if (!trimmedName) {
    return { ok: false, message: 'Please enter your full name.' };
  }

  const looksLikeEmail = identifier.includes('@');
  if (looksLikeEmail && !isValidEmail(identifier)) {
    return { ok: false, message: 'Please enter a valid email address (e.g. name@gmail.com).' };
  }

  const digits = normalizePhone(identifier);
  if (!looksLikeEmail && digits.length < 10) {
    return { ok: false, message: 'Please enter a valid email address or 10-digit mobile number.' };
  }

  if (!password || password.length < 6) {
    return { ok: false, message: 'Password must be at least 6 characters.' };
  }

  const normEmail = looksLikeEmail ? normalizeEmail(identifier) : '';
  const existing = normEmail ? findAccountByEmail(normEmail) : findAccountByPhone(digits);

  if (existing && existing.passwordHash) {
    return {
      ok: false,
      code: 'ACCOUNT_EXISTS',
      message: `An account for ${normEmail || identifier} already exists. Please sign in instead.`,
    };
  }

  const user = signInAndPersistAccount({
    id: existing?.id || (normEmail ? makeStableUserId('usr', normEmail) : makeStableUserId('usr_mob', digits)),
    name: trimmedName,
    email: normEmail,
    phone: !looksLikeEmail ? `+91 ${digits}` : '',
    method: looksLikeEmail ? 'Local Email Account' : 'Local Mobile Account',
    role: role || 'Electronics Student',
    isVerified: Boolean(existing?.oauthVerified),
    passwordHash: hashSecret(password),
  });

  return { ok: true, user };
}

/**
 * Signs in an existing registered user by email & password.
 */
export function verifyEmailCredentials(emailInput, passwordInput) {
  const normEmail = normalizeEmail(emailInput);
  if (!isValidEmail(normEmail)) {
    return { ok: false, code: 'INVALID_EMAIL', message: 'Please enter a valid email address (e.g. name@gmail.com).' };
  }
  if (!passwordInput || passwordInput.length < 6) {
    return { ok: false, code: 'INVALID_PASSWORD', message: 'Password must be at least 6 characters.' };
  }

  const existing = findAccountByEmail(normEmail);
  if (!existing) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      message: `No registered account found for ${normEmail}. Create a local account or sign in with verified Google OAuth.`,
    };
  }

  if (!existing.passwordHash) {
    return {
      ok: false,
      code: 'GOOGLE_ONLY',
      message: `${normEmail} uses Google Sign-In and has no password set. Sign in with Google or register a password first.`,
    };
  }

  if (existing.passwordHash !== hashSecret(passwordInput)) {
    return {
      ok: false,
      code: 'WRONG_PASSWORD',
      message: 'Incorrect password for this email address.',
    };
  }

  const user = signInAndPersistAccount({
    ...existing,
    method: existing.oauthVerified ? 'Google + Password' : 'Local Email Account',
  });

  return { ok: true, user };
}

/**
 * Syncs profile edits from AccountSettingsModal back into the persistent accounts directory.
 */
export function updatePersistedUserProfile(updatedUser) {
  if (!updatedUser) return null;
  const accounts = getStoredAccounts();
  const normEmail = normalizeEmail(updatedUser.email);
  const normPhone = normalizePhone(updatedUser.phone);

  const existing =
    (normEmail && accounts[`email:${normEmail}`]) ||
    (normPhone.length >= 10 && accounts[`phone:${normPhone}`]) ||
    null;

  const merged = {
    ...existing,
    ...updatedUser,
    email: normEmail || existing?.email || '',
    updatedAt: new Date().toISOString(),
  };

  if (normEmail) accounts[`email:${normEmail}`] = merged;
  if (normPhone.length >= 10) accounts[`phone:${normPhone}`] = merged;
  saveStoredAccounts(accounts);

  return setActiveSessionUser(merged);
}

export function getConfiguredGoogleClientId() {
  try {
    const envClientId = import.meta?.env?.VITE_GOOGLE_CLIENT_ID;
    if (envClientId && String(envClientId).trim()) return String(envClientId).trim();
    return (localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveGoogleClientId(clientId) {
  try {
    const trimmed = String(clientId || '').trim();
    if (trimmed) {
      localStorage.setItem(GOOGLE_CLIENT_ID_KEY, trimmed);
    } else {
      localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
    }
  } catch (err) {
    console.error('Failed to save Google Client ID:', err);
  }
}

let gsiLoadPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser environment.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not connect to accounts.google.com.'));
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

/**
 * Triggers real Google OAuth 2.0 authentication via accounts.google.com.
 * Only accounts authenticated by Google's userinfo endpoint receive oauthVerified: true.
 */
export async function requestRealGoogleOAuth(clientId) {
  const cleanCid = String(clientId || '').trim();
  if (!cleanCid || !cleanCid.endsWith('.apps.googleusercontent.com')) {
    throw new Error('Please enter a valid Google OAuth Web Client ID ending in .apps.googleusercontent.com');
  }

  await loadGoogleIdentityScript();
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Identity Services failed to initialize.');
  }

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: cleanCid,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error) {
            reject(new Error(tokenResponse.error_description || tokenResponse.error));
            return;
          }
          try {
            const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
            });
            if (!res.ok) {
              throw new Error('Failed to verify Google user profile.');
            }
            const profile = await res.json();
            if (!profile.email || profile.email_verified === false) {
              throw new Error('Google account email is missing or unverified.');
            }
            const user = signInAndPersistAccount({
              id: makeStableUserId('usr_g', profile.sub || profile.email),
              name: profile.name || deriveNameFromEmail(profile.email),
              email: profile.email,
              avatar: profile.picture || null,
              avatarType: profile.picture ? 'custom' : 'none',
              method: 'Google Account (Verified)',
              oauthVerified: true,
              isVerified: true,
              role: 'Hardware Innovator',
            });
            resolve(user);
          } catch (err) {
            reject(err);
          }
        },
        error_callback: (err) => {
          reject(new Error(err?.message || 'Google sign-in popup was cancelled or blocked.'));
        },
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      reject(err);
    }
  });
}
