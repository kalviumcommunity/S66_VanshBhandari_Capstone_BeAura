// For public navigation only. Private pages verify the session with the API.
export default function readCachedUser() {
  try {
    if (!localStorage.getItem('token')) return null;
    const user = JSON.parse(localStorage.getItem('user'));
    if (typeof user?.name !== 'string' || typeof user.email !== 'string') return null;
    return user;
  } catch {
    return null;
  }
}
