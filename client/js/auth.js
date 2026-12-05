/* ==========================================================================
   auth.js — login / register page logic.
   ========================================================================== */

(function () {
  'use strict';

  const page = document.body.dataset.page;

  function safeRedirect() {
    const value = new URLSearchParams(window.location.search).get('redirect');
    if (value && value.startsWith('/') && !value.startsWith('//')) return value;
    return null;
  }

  function showError(form, message) {
    let box = form.querySelector('.form-error');
    if (!box) {
      box = document.createElement('div');
      box.className = 'form-error';
      box.setAttribute('role', 'alert');
      form.prepend(box);
    }
    box.textContent = message;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearError(form) {
    const box = form.querySelector('.form-error');
    if (box) box.remove();
  }

  // Already signed in? Send the visitor where they were headed.
  if ((page === 'login' || page === 'register') && getToken()) {
    const user = getStoredUser();
    const destination =
      user && user.role === 'admin' ? '/admin/dashboard.html' : safeRedirect() || '/index.html';
    window.location.replace(destination);
    return;
  }

  /* ------------------------------------------------------------------------
     Password visibility toggles
     ------------------------------------------------------------------------ */

  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const visible = input.type === 'text';
      input.type = visible ? 'password' : 'text';
      button.setAttribute('aria-label', visible ? 'Show password' : 'Hide password');
      button.classList.toggle('active', !visible);
    });
  });

  /* ------------------------------------------------------------------------
     Login
     ------------------------------------------------------------------------ */

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const submit = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearError(loginForm);

      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;

      if (!email || !password) {
        showError(loginForm, 'Please enter both your email and password.');
        return;
      }

      setButtonBusy(submit, true, 'Signing in…');
      try {
        const data = await api.post('/auth/login', { email, password });
        setSession(data.token, data.user);
        toast(`Welcome back, ${data.user.name.split(' ')[0]}!`);
        const destination =
          data.user.role === 'admin'
            ? '/admin/dashboard.html'
            : safeRedirect() || '/index.html';
        window.setTimeout(() => window.location.assign(destination), 500);
      } catch (error) {
        showError(loginForm, error.message);
        setButtonBusy(submit, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Register
     ------------------------------------------------------------------------ */

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const submit = registerForm.querySelector('button[type="submit"]');

    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearError(registerForm);

      const name = registerForm.name.value.trim();
      const email = registerForm.email.value.trim();
      const password = registerForm.password.value;
      const confirm = registerForm.confirmPassword.value;

      if (name.length < 2) {
        showError(registerForm, 'Please enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showError(registerForm, 'Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        showError(registerForm, 'Password must be at least 6 characters.');
        return;
      }
      if (password !== confirm) {
        showError(registerForm, 'Passwords do not match.');
        return;
      }

      setButtonBusy(submit, true, 'Creating account…');
      try {
        const data = await api.post('/auth/register', { name, email, password });
        setSession(data.token, data.user);
        toast('Your account is ready. Welcome to NovaCart!');
        const destination = safeRedirect() || '/index.html';
        window.setTimeout(() => window.location.assign(destination), 500);
      } catch (error) {
        showError(registerForm, error.message);
        setButtonBusy(submit, false);
      }
    });
  }
})();
