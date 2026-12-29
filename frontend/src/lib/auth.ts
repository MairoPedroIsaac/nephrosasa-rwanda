import apiClient, { errorMessage } from './api';
import { t } from './i18n';
import { clearStoredUser, getCurrentUser, storeUser } from './session';

export { getCurrentUser };
export type { User } from './session';

/** True if this browser has a logged-in user. The server still checks every request. */
export const isAuthenticated = () => getCurrentUser() !== null;

export const login = async ({ email, password }: { email: string; password: string }) => {
  try {
    const { data } = await apiClient.post('/auth/login/', { email, password });
    clearStoredUser();
    const user = { ...data.user, is_first_login: data.is_first_login };
    storeUser(user);
    return { success: true as const, user };
  } catch (error) {
    return { success: false as const, error: errorMessage(error, t('We could not log you in. Please try again.')) };
  }
};

export const register = async (role: 'patient' | 'doctor', details: Record<string, unknown>) => {
  try {
    const { data } = await apiClient.post(role === 'doctor' ? '/auth/register/doctor/' : '/auth/register/', details);
    clearStoredUser();
    storeUser({ ...data.user, is_first_login: true });
    return { success: true as const };
  } catch (error) {
    return {
      success: false as const,
      error: errorMessage(error, t('We could not create your account. Please check your details and try again.')),
    };
  }
};

/** Cancel the session on the server too, so a copied login stops working. */
export const logout = async () => {
  try {
    await apiClient.post('/auth/logout/', {}, { timeout: 8000 });
  } catch {
    // Offline or asleep: this device still forgets the user
  }
  clearStoredUser();
  window.location.assign('/en/login');
};
