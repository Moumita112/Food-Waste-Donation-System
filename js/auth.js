/* ===================================================
   auth.js – Login / Register page logic
   =================================================== */

/* Redirect if already logged in */
(function checkAuth() {
  const token = localStorage.getItem('fw_token');
  const user  = JSON.parse(localStorage.getItem('fw_user') || 'null');
  if (token && user) routeByRole(user.role);
})();

/* ──────────────────────────────────────────────────
   Tab switching
   ────────────────────────────────────────────────── */
function switchTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('form-login').style.display    = isLogin ? 'block' : 'none';
  document.getElementById('form-register').style.display = isLogin ? 'none' : 'block';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
  clearAlert('auth-alert');
  // Check hash
  if (!isLogin) history.replaceState(null, '', '#register');
  else history.replaceState(null, '', window.location.pathname);
}

// Open register tab from URL hash
if (window.location.hash === '#register') switchTab('register');

/* ──────────────────────────────────────────────────
   Password visibility toggle
   ────────────────────────────────────────────────── */
function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.type = input.type === 'password' ? 'text' : 'password';
  btn.textContent = input.type === 'password' ? '👁️' : '🙈';
}

/* ──────────────────────────────────────────────────
   Fill demo credentials
   ────────────────────────────────────────────────── */
function fillDemo(email, password) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = password;
  showToast(`Demo credentials filled for ${email.split('@')[0]}`, 'info');
}

/* ──────────────────────────────────────────────────
   Geolocation
   ────────────────────────────────────────────────── */
function getLocation() {
  if (!navigator.geolocation) {
    showAlert('auth-alert', 'Geolocation not supported by your browser.', 'error');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      document.getElementById('reg-lat').value = pos.coords.latitude.toFixed(6);
      document.getElementById('reg-lon').value = pos.coords.longitude.toFixed(6);
      showToast('Location captured successfully!', 'success');
    },
    () => showAlert('auth-alert', 'Unable to get location. Please enter coordinates manually.', 'error')
  );
}

/* ──────────────────────────────────────────────────
   Handle Login
   ────────────────────────────────────────────────── */
async function handleLogin(e) {
  e.preventDefault();
  clearAlert('auth-alert');
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) { showAlert('auth-alert', 'Please fill in all fields.'); return; }

  setLoading('login', true);
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || 'Invalid credentials');
    }
    const data = await res.json();
    localStorage.setItem('fw_token', data.token);
    localStorage.setItem('fw_user', JSON.stringify({
      id: data.id, email: data.email, role: data.role,
      organizationName: data.organizationName || email.split('@')[0]
    }));
    showAlert('auth-alert', '✅ Login successful! Redirecting...', 'success');
    setTimeout(() => routeByRole(data.role), 1000);
  } catch (err) {
    showAlert('auth-alert', err.message || 'Login failed. Please try again.');
  } finally {
    setLoading('login', false);
  }
}

/* ──────────────────────────────────────────────────
   Handle Register
   ────────────────────────────────────────────────── */
async function handleRegister(e) {
  e.preventDefault();
  clearAlert('auth-alert');

  const role  = document.querySelector('input[name="role"]:checked')?.value;
  const email = document.getElementById('reg-email').value.trim();
  const pwd   = document.getElementById('reg-password').value;
  const org   = document.getElementById('reg-org').value.trim();
  const phone = document.getElementById('reg-phone').value.trim();
  const addr  = document.getElementById('reg-address').value.trim();
  const lat   = parseFloat(document.getElementById('reg-lat').value);
  const lon   = parseFloat(document.getElementById('reg-lon').value);

  if (!email || !pwd || !org || !phone || !addr || isNaN(lat) || isNaN(lon)) {
    showAlert('auth-alert', 'Please fill in all required fields.'); return;
  }
  if (pwd.length < 6) {
    showAlert('auth-alert', 'Password must be at least 6 characters.'); return;
  }

  setLoading('register', true);
  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pwd, role, organizationName: org, phoneNumber: phone, address: addr, latitude: lat, longitude: lon })
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(msg || 'Registration failed');
    }
    showAlert('auth-alert', '🎉 Account created! You can now sign in.', 'success');
    setTimeout(() => switchTab('login'), 2000);
    // Pre-fill email
    document.getElementById('login-email').value = email;
  } catch (err) {
    showAlert('auth-alert', err.message || 'Registration failed. Please try again.');
  } finally {
    setLoading('register', false);
  }
}

/* ──────────────────────────────────────────────────
   Loading state toggle
   ────────────────────────────────────────────────── */
function setLoading(formType, loading) {
  const btn  = document.getElementById(`${formType}-submit`);
  const text = document.getElementById(`${formType}-btn-text`);
  const spin = document.getElementById(`${formType}-spinner`);
  if (btn) btn.disabled = loading;
  if (text) text.style.display = loading ? 'none' : '';
  if (spin) spin.style.display = loading ? '' : 'none';
}
