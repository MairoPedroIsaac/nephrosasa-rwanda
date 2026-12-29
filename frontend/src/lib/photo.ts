import apiClient from './api';
import { getCurrentUser, storeUser } from './session';

/** Upload a new profile photo. Returns the updated user. */
export const uploadPhoto = async (file: File) => {
  const form = new FormData();
  form.append('photo', file);
  const { data } = await apiClient.put('/auth/profile/photo/', form);
  storeUser(data.user);
  return getCurrentUser();
};

/** Delete the profile photo from the server too. Returns the updated user. */
export const removePhoto = async () => {
  const { data } = await apiClient.delete('/auth/profile/photo/');
  storeUser(data.user);
  return getCurrentUser();
};
