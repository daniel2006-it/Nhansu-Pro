// Trang gốc "/": đưa người dùng tới đúng khu vực
import { api, getToken, startPage } from './api.js';

if (!getToken()) location.replace('/login.html');
else {
  api('/auth/me')
    .then((user) => location.replace(startPage(user) + location.hash))
    .catch((error) => { document.body.textContent = error.message; });
}
