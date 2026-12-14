/**
 * OWNER ACCESS - On_God's Jersey Centre
 * Simple client-side demo login for the owner dashboard.
 *
 * IMPORTANT: This is not real server security. Anyone with browser dev tools
 * can bypass a client-side login. Use a backend before handling real accounts.
 */
(function () {
  'use strict';

  // Change these owner credentials when you are ready.
  var OWNER_ACCOUNTS = [
    { username: 'owner', password: 'OnGod2026!' }
  ];

  var TOKEN_KEY_LOCAL = 'ongods_owner_auth_v1';
  var TOKEN_KEY_SESSION = 'ongods_owner_session_v1';
  var AUTH_TOKEN = 'ongods-owner-authenticated-v1';

  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }

  function isAuthenticated() {
    try {
      return localStorage.getItem(TOKEN_KEY_LOCAL) === AUTH_TOKEN ||
        sessionStorage.getItem(TOKEN_KEY_SESSION) === AUTH_TOKEN;
    } catch (e) {
      return false;
    }
  }

  function login(username, password, remember) {
    var cleanUsername = String(username || '').trim().toLowerCase();
    var cleanPassword = String(password || '');
    var valid = OWNER_ACCOUNTS.some(function (account) {
      return account.username.toLowerCase() === cleanUsername && account.password === cleanPassword;
    });

    if (!valid) return false;

    try {
      if (remember) {
        localStorage.setItem(TOKEN_KEY_LOCAL, AUTH_TOKEN);
        sessionStorage.removeItem(TOKEN_KEY_SESSION);
      } else {
        sessionStorage.setItem(TOKEN_KEY_SESSION, AUTH_TOKEN);
        localStorage.removeItem(TOKEN_KEY_LOCAL);
      }
    } catch (e) {
      // Storage may be blocked; keep the user logged in for this page load only.
      sessionStorage.setItem(AUTH_TOKEN, AUTH_TOKEN);
    }
    return true;
  }

  function logout() {
    try {
      localStorage.removeItem(TOKEN_KEY_LOCAL);
      sessionStorage.removeItem(TOKEN_KEY_SESSION);
      sessionStorage.removeItem(AUTH_TOKEN);
    } catch (e) {}
  }

  function safeNext() {
    var next = '';
    try {
      next = new URLSearchParams(window.location.search).get('next') || '';
    } catch (e) {}
    return /^owner\.html(?:#[A-Za-z0-9_-]+)?$/.test(next) ? next : 'owner.html';
  }

  function requireOwnerAuth() {
    if (isAuthenticated()) return true;
    var hash = window.location.hash || '';
    var next = 'owner.html' + (/^#[A-Za-z0-9_-]+$/.test(hash) ? hash : '');
    window.location.replace('login.html?next=' + encodeURIComponent(next));
    return false;
  }

  window.OwnerAuth = {
    isAuthenticated: isAuthenticated,
    login: login,
    logout: logout,
    safeNext: safeNext,
    requireOwnerAuth: requireOwnerAuth
  };

  var yearEl = qs('#footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var path = window.location.pathname || '';
  var isOwnerPage = /owner\.html$/i.test(path);
  var isLoginPage = /login\.html$/i.test(path);

  if (isOwnerPage) {
    requireOwnerAuth();

    // Recheck if the page is restored from the browser back/forward cache.
    window.addEventListener('pageshow', function () { requireOwnerAuth(); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) requireOwnerAuth();
    });

    var logoutBtn = qs('#owner-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        logout();
        window.location.replace('login.html');
      });
    }
  }

  if (isLoginPage) {
    if (isAuthenticated()) {
      window.location.replace(safeNext());
      return;
    }

    var form = qs('#owner-login-form');
    var error = qs('#login-error');
    var userInput = qs('#login-username');
    var passInput = qs('#login-password');
    var rememberInput = qs('#login-remember');
    var toggleBtn = qs('#toggle-password');

    if (toggleBtn && passInput) {
      toggleBtn.addEventListener('click', function () {
        var isPassword = passInput.getAttribute('type') === 'password';
        passInput.setAttribute('type', isPassword ? 'text' : 'password');
        toggleBtn.textContent = isPassword ? 'Hide' : 'Show';
        toggleBtn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (error) error.textContent = '';

        var username = userInput ? userInput.value : '';
        var password = passInput ? passInput.value : '';
        var remember = rememberInput ? rememberInput.checked : false;

        if (!login(username, password, remember)) {
          if (error) error.textContent = 'Incorrect username or password. Please try again.';
          if (passInput) {
            passInput.classList.add('has-error');
            passInput.focus();
          }
          return;
        }

        window.location.replace(safeNext());
      });

      [userInput, passInput].forEach(function (el) {
        if (el) {
          el.addEventListener('input', function () {
            el.classList.remove('has-error');
            if (error) error.textContent = '';
          });
        }
      });
    }
  }
})();
