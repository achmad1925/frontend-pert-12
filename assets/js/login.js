import { loginUser, registerUser } from './api_service.js';
import { saveAuthSession, getAccessToken, getCurrentUser } from './auth_storage.js';

// Jika sudah punya sesi valid, langsung arahkan ke halaman utama
if (getAccessToken() && getCurrentUser()) {
  window.location.href = 'index.html';
}

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const alertBox = document.getElementById('auth-alert');

const showAlert = (message, type = 'error') => {
  alertBox.textContent = message;
  alertBox.className = `alert-box ${type === 'success' ? 'alert-success' : 'alert-error'}`;
};

const clearAlert = () => {
  alertBox.textContent = '';
  alertBox.className = 'alert-box';
};

tabLogin.addEventListener('click', () => {
  clearAlert();
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
});

tabRegister.addEventListener('click', () => {
  clearAlert();
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
});

// Submit Login menggunakan Email & Password
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const emailEl = document.getElementById('login-email');
  const passEl = document.getElementById('login-password');
  const emailErr = document.getElementById('login-email-err');
  const passErr = document.getElementById('login-pass-err');
  const btnLogin = document.getElementById('btn-login');

  emailErr.textContent = '';
  passErr.textContent = '';

  const email = emailEl.value.trim();
  const password = passEl.value;

  let valid = true;
  if (!email || !email.includes('@')) {
    emailErr.textContent = 'Masukkan alamat email yang valid.';
    valid = false;
  }
  if (!password) {
    passErr.textContent = 'Password wajib diisi.';
    valid = false;
  }
  if (!valid) return;

  btnLogin.disabled = true;
  btnLogin.textContent = 'Memverifikasi...';

  try {
    const res = await loginUser(email, password);
    saveAuthSession(res.access_token, res.user);
    showAlert(`Login berhasil sebagai ${res.user.role.toUpperCase()} (${res.user.email}). Mengalihkan...`, 'success');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 600);
  } catch (err) {
    showAlert(err.message, 'error');
  } finally {
    btnLogin.disabled = false;
    btnLogin.textContent = 'Masuk ke Dashboard';
  }
});

// Submit Register Akun Baru
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;
  const btnReg = document.getElementById('btn-register');

  document.getElementById('reg-user-err').textContent = username.length < 4 ? 'Username minimal 4 karakter.' : '';
  document.getElementById('reg-email-err').textContent = !email.includes('@') ? 'Format email tidak valid.' : '';
  document.getElementById('reg-pass-err').textContent = password.length < 8 ? 'Password minimal 8 karakter.' : '';

  if (username.length < 4 || !email.includes('@') || password.length < 8) return;

  btnReg.disabled = true;
  btnReg.textContent = 'Mendaftarkan...';

  try {
    await registerUser({ username, email, password, role });
    registerForm.reset();
    tabLogin.click();
    document.getElementById('login-email').value = email;
    showAlert(`Akun (${role.toUpperCase()}) berhasil dibuat! Silakan masuk dengan email & password Anda.`, 'success');
  } catch (err) {
    showAlert(err.message, 'error');
  } finally {
    btnReg.disabled = false;
    btnReg.textContent = 'Daftarkan Akun';
  }
});
