/** The code inside a share link, or the text itself when only the code was pasted. */
export const shareToken = (text: string): string => {
  const token = text.trim().split('/shared-record/').pop()?.split(/[/?#]/)[0] ?? '';
  return /^[\w-]{20,}$/.test(token) ? token : '';
};
