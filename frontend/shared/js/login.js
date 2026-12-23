import { api, setToken, getToken, startPage } from './api.js';
import { icon } from './icons.js';

if (getToken()) location.replace('/');

document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon, 22); });

const form = document.getElementById('login-form');
const message = document.getElementById('login-message');
const password = document.getElementById('password');

document.getElementById('toggle-password').addEventListener('click', (event) => {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  event.target.textContent = show ? 'Ẩn' : 'Hiện';
});

document.getElementById('forgot').addEventListener('click', () => {
  message.className = 'form-message info';
  message.textContent = 'Vui lòng liên hệ phòng Nhân sự để được đặt lại mật khẩu.';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('[type=submit]');
  message.className = 'form-message';
  message.textContent = '';
  button.disabled = true;
  const remember = form.elements.remember.checked;
  try {
    const { token, user } = await api('/auth/login', {
      method: 'POST',
      body: { username: form.elements.username.value, password: password.value, remember }
    });
    setToken(token, remember);
    location.replace(startPage(user));
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});
