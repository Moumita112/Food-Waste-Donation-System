/* ===================================================
   main.js – Shared utilities for all pages
   =================================================== */

const API_BASE = 'http://localhost:18080/api';

/* ──────────────────────────────────────────────────
   Token / Auth helpers
   ────────────────────────────────────────────────── */
const getToken   = () => localStorage.getItem('fw_token');
const getUser    = () => JSON.parse(localStorage.getItem('fw_user') || 'null');
const isLoggedIn = () => !!(getToken() && getUser());

/**
 * Auth guard — redirects to login if not authenticated or wrong role.
 * Pass role as string (e.g. 'RESTAURANT') or null to allow any role.
 */
function requireAuth(role) {
  const token = getToken();
  const user  = getUser();
  if (!token || !user) {
    window.location.replace('../pages/login.html');
    return;
  }
  if (role && user.role !== role) {
    // Redirect to correct dashboard instead of blocking
    routeByRole(user.role);
  }
}

function routeByRole(role) {
  const map = {
    RESTAURANT: 'restaurant-dashboard.html',
    NGO:        'ngo-dashboard.html',
    ADMIN:      'admin-dashboard.html'
  };
  const page = map[role] || 'landing.html';
  // Support being called from both pages/ and root level
  const inPages = window.location.pathname.includes('/pages/');
  window.location.replace(inPages ? page : 'pages/' + page);
}

function logout() {
  localStorage.removeItem('fw_token');
  localStorage.removeItem('fw_user');
  window.location.replace('../pages/landing.html');
}

/* ──────────────────────────────────────────────────
   HTTP helper with JWT
   ────────────────────────────────────────────────── */
async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    if (res.status === 401) {
      // Token expired or invalid — force re-login
      localStorage.removeItem('fw_token');
      localStorage.removeItem('fw_user');
      window.location.replace('../pages/login.html');
      return null;
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }
    const ct = res.headers.get('content-type');
    if (ct && ct.includes('application/json')) return res.json();
    return null;
  } catch (err) {
    console.error(`API Error [${endpoint}]:`, err);
    throw err;
  }
}

/* ──────────────────────────────────────────────────
   Toast Notifications
   ────────────────────────────────────────────────── */
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '✅'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3500);
}

/* ──────────────────────────────────────────────────
   Modal Controls
   ────────────────────────────────────────────────── */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}
// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

/* ──────────────────────────────────────────────────
   Section navigation (dashboard)
   ────────────────────────────────────────────────── */
function showSection(name, linkEl) {
  document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  const section = document.getElementById(`section-${name}`);
  if (section) section.classList.add('active');
  if (linkEl) linkEl.classList.add('active');
  // Close sidebar + overlay on mobile after navigation
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  if (window.innerWidth < 1024) {
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }
  return false;
}

/* ──────────────────────────────────────────────────
   Sidebar toggle (mobile)
   ────────────────────────────────────────────────── */
function toggleSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebar-overlay');
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('open');
  if (overlay) overlay.classList.toggle('show', isOpen);
}

/* ──────────────────────────────────────────────────
   Navbar scroll effect (landing)
   ────────────────────────────────────────────────── */
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
}

/* ──────────────────────────────────────────────────
   Format helpers
   ────────────────────────────────────────────────── */
function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch { return iso; }
}

function formatDateShort(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  } catch { return iso; }
}

function timeUntil(iso) {
  if (!iso) return '—';
  const diff = new Date(iso) - new Date();
  if (diff < 0) return '<span style="color:#f87171;">Expired</span>';
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function statusBadge(status) {
  const classes = {
    AVAILABLE: 'badge-green',
    CLAIMED:   'badge-teal',
    DELIVERED: 'badge-blue',
    PENDING:   'badge-orange',
    CONFIRMED: 'badge-teal',
    COMPLETED: 'badge-green'
  };
  return `<span class="badge ${classes[status] || 'badge-blue'}">${status || '—'}</span>`;
}

function roleBadge(role) {
  const map = { RESTAURANT: 'badge-green', NGO: 'badge-orange', ADMIN: 'badge-purple' };
  return `<span class="badge ${map[role] || 'badge-blue'}">${role}</span>`;
}

function foodEmoji(type) {
  const t = (type || '').toLowerCase();
  if (t.includes('veg')) return '🥦';
  if (t.includes('fruit')) return '🍎';
  if (t.includes('bak') || t.includes('bread')) return '🍞';
  if (t.includes('pasta') || t.includes('rice') || t.includes('noodle')) return '🍝';
  if (t.includes('pizza')) return '🍕';
  if (t.includes('soup') || t.includes('stew')) return '🍜';
  if (t.includes('salad')) return '🥗';
  if (t.includes('sandwich') || t.includes('wrap')) return '🥪';
  if (t.includes('dairy') || t.includes('milk') || t.includes('cheese')) return '🧀';
  if (t.includes('chicken') || t.includes('meat') || t.includes('beef')) return '🍗';
  if (t.includes('fish') || t.includes('seafood')) return '🐟';
  if (t.includes('dessert') || t.includes('cake') || t.includes('sweet')) return '🧁';
  if (t.includes('meal') || t.includes('cooked') || t.includes('curry')) return '🍲';
  return '🍽️';
}

function showAlert(containerId, message, type = 'error') {
  const el = document.getElementById(containerId);
  if (!el) return;
  const icon = type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '❌';
  el.innerHTML = `<div class="alert alert-${type}"><span>${icon}</span>${message}</div>`;
}
function clearAlert(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = '';
}

/* ──────────────────────────────────────────────────
   Sidebar user info
   ────────────────────────────────────────────────── */
function populateSidebarUser() {
  const user = getUser();
  if (!user) return;
  const nameEl    = document.getElementById('sidebar-name');
  const avatarEl  = document.getElementById('sidebar-avatar');
  const topAvatar = document.getElementById('topbar-avatar');
  const initial = (user.organizationName || user.email || 'U')[0].toUpperCase();
  if (nameEl)    nameEl.textContent = user.organizationName || user.email || 'User';
  if (avatarEl)  avatarEl.textContent = initial;
  if (topAvatar) topAvatar.textContent = initial;
}

/* ──────────────────────────────────────────────────
   Mark all notifications read
   ────────────────────────────────────────────────── */
async function markAllRead() {
  try {
    await apiFetch('/notifications/read-all', { method: 'PUT' });
    document.querySelectorAll('.notif-item').forEach(el => el.classList.remove('unread'));
    document.querySelectorAll('.notif-unread-dot').forEach(el => el.remove());
    const dot = document.getElementById('notif-dot');
    const cnt = document.getElementById('notif-count');
    if (dot) dot.style.display = 'none';
    if (cnt) cnt.style.display = 'none';
    showToast('All notifications marked as read');
  } catch {
    showToast('Could not mark notifications as read', 'error');
  }
}

/* ──────────────────────────────────────────────────
   Notification item renderer
   ────────────────────────────────────────────────── */
function renderNotifications(container, notifications) {
  if (!notifications || !notifications.length) {
    container.innerHTML = `<div class="empty-state" style="padding:3rem;"><div class="empty-icon">🔔</div><p>No notifications yet</p></div>`;
    return;
  }
  const icons = {
    FOOD_AVAILABLE:    '🍽️',
    FOOD_CLAIMED:      '📦',
    DONATION_CONFIRMED:'✅',
    DONATION_COMPLETED:'🎉'
  };
  container.innerHTML = notifications.map(n => `
    <div class="notif-item ${n.isRead ? '' : 'unread'}" onclick="markOneRead(${n.id}, this)">
      <div class="notif-icon">${icons[n.notificationType] || '🔔'}</div>
      <div style="flex:1;">
        <div class="notif-message">${n.message}</div>
        <div class="notif-time">${formatDate(n.createdAt)}</div>
      </div>
      ${!n.isRead ? '<div class="notif-unread-dot"></div>' : ''}
    </div>
  `).join('');
}

async function markOneRead(id, el) {
  try {
    await apiFetch(`/notifications/${id}/read`, { method: 'PUT' });
    el.classList.remove('unread');
    const dot = el.querySelector('.notif-unread-dot');
    if (dot) dot.remove();
  } catch { /* silent */ }
}
