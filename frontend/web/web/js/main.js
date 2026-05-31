/* ===================================================
   main.js – Shared utilities for all pages
   =================================================== */

const API_BASE = 'http://localhost:8080/api';

/* ──────────────────────────────────────────────────
   Token / Auth helpers  [AUTH DISABLED – UI preview]
   ────────────────────────────────────────────────── */
const DEMO_USER = { organizationName: 'Demo User', email: 'demo@foodbridge.app', role: 'RESTAURANT' };

const getToken   = () => 'demo-token';
const getUser    = () => DEMO_USER;
const isLoggedIn = () => true;

// Auth guard – no-op during UI preview
function requireAuth(role) { /* disabled */ }

function routeByRole(role) {
  const map = { RESTAURANT: 'restaurant-dashboard.html', NGO: 'ngo-dashboard.html', ADMIN: 'admin-dashboard.html' };
  window.location.replace(map[role] || 'landing.html');
}

function logout() {
  window.location.replace('../index.html');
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
    if (res.status === 401) { console.warn('401 – auth disabled during preview'); return null; }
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
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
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
  // Hide all sections
  document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  // Show target
  const section = document.getElementById(`section-${name}`);
  if (section) section.classList.add('active');
  if (linkEl) linkEl.classList.add('active');
  return false;
}

/* ──────────────────────────────────────────────────
   Sidebar toggle (mobile)
   ────────────────────────────────────────────────── */
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('open');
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
    return new Date(iso).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
  } catch { return iso; }
}
function formatDateShort(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
  } catch { return iso; }
}
function timeUntil(iso) {
  if (!iso) return '—';
  const diff = new Date(iso) - new Date();
  if (diff < 0) return '<span style="color:#f87171;">Expired</span>';
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  if (h > 24) return `${Math.floor(h/24)}d ${h%24}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function statusBadge(status) {
  return `<span class="badge badge-${status}">${status}</span>`;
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
  return '🍲';
}

function showAlert(containerId, message, type = 'error') {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}"><span>${type === 'success' ? '✅' : type === 'info' ? 'ℹ️' : '❌'}</span>${message}</div>`;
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
  const nameEl   = document.getElementById('sidebar-name');
  const avatarEl = document.getElementById('sidebar-avatar');
  const topAvatar = document.getElementById('topbar-avatar');
  const initial = user.organizationName ? user.organizationName[0].toUpperCase() : 'D';
  if (nameEl)    nameEl.textContent = user.organizationName || 'Demo User';
  if (avatarEl)  avatarEl.textContent = initial;
  if (topAvatar) topAvatar.textContent = initial;
}

/* ──────────────────────────────────────────────────
   Mark all read helper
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
    // Silently handle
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
  const icons = { FOOD_AVAILABLE: '🍽️', FOOD_CLAIMED: '📦', DONATION_CONFIRMED: '✅', DONATION_COMPLETED: '🎉' };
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
  } catch {}
}
