const AUTH_KEYS = {
  TOKEN: 'stikom_jwt_access_token',
  USER: 'stikom_jwt_user_profile'
};

export const saveAuthSession = (accessToken, userObj) => {
  try {
    localStorage.setItem(AUTH_KEYS.TOKEN, accessToken);
    localStorage.setItem(AUTH_KEYS.USER, JSON.stringify(userObj));
  } catch (err) {
    console.error('Gagal menyimpan sesi autentikasi:', err);
  }
};

export const getAccessToken = () => {
  try {
    return localStorage.getItem(AUTH_KEYS.TOKEN) || '';
  } catch {
    return '';
  }
};

export const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearAuthSession = () => {
  try {
    localStorage.removeItem(AUTH_KEYS.TOKEN);
    localStorage.removeItem(AUTH_KEYS.USER);
  } catch (err) {
    console.error('Gagal menghapus sesi:', err);
  }
};

export const requireAuthOrRedirect = () => {
  const token = getAccessToken();
  const user = getCurrentUser();
  if (!token || !user || !user.role) {
    clearAuthSession();
    window.location.href = 'login.html';
    return null;
  }
  return { token, user };
};
