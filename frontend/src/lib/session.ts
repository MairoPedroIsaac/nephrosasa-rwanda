/**
 * What this browser remembers about the logged-in user: only the details shown
 * on screen. Passwords and login tokens are never kept here.
 */
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  user_type: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  role?: 'patient' | 'doctor';
  profile_picture?: string | null;
  email_verified?: boolean;
  deletion_requested?: boolean;
  date_joined?: string;
  last_login?: string;
  is_first_login?: boolean;
}

const USER = 'user';
const DRAFT = 'nephrosasa_vitals_form';

export const getCurrentUser = (): User | null => {
  try {
    return JSON.parse(localStorage.getItem(USER) || 'null');
  } catch {
    return null;
  }
};

/** Save the user, keeping anything not given. Pages listening for changes update themselves. */
export const storeUser = (user: Partial<User>) => {
  localStorage.setItem(USER, JSON.stringify({ ...getCurrentUser(), ...user }));
  window.dispatchEvent(new Event('userProfileUpdated'));
};

/** Forget everything about the user on this device, including an unsent reading. */
export const clearStoredUser = () => {
  localStorage.removeItem(USER);
  sessionStorage.removeItem(DRAFT);
};

/** Delete passwords, tokens and drafts that older versions of the site saved in the browser. */
export const removeOldSecrets = () => {
  if (localStorage.getItem('access_token')) localStorage.removeItem(USER);
  for (const key of ['access_token', 'refresh_token', 'nephrosasa_remembered_credentials', DRAFT]) {
    localStorage.removeItem(key);
  }
};

/** An unsent reading. It is tied to one user and disappears when the tab is closed. */
export const saveDraft = (value: object) => {
  sessionStorage.setItem(DRAFT, JSON.stringify({ user: getCurrentUser()?.id, value }));
};

export const loadDraft = <T,>(): T | null => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
    return draft && draft.user === getCurrentUser()?.id ? draft.value : null;
  } catch {
    return null;
  }
};

export const clearDraft = () => sessionStorage.removeItem(DRAFT);
