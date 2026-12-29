import axios from 'axios';

/** True when the server says record sharing is switched off for everyone. */
export const isSharingPaused = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 503 && error.response.data?.code === 'sharing_paused';
