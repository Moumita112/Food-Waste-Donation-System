/* ===================================================
   admin-dashboard.js
   =================================================== */
requireAuth('ADMIN');
populateSidebarUser();

let allUsers    = [];
let allListings = [];
let allTasks    = [];

/* ──────────────────────────────────────────────────
   Init
   ────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  loadOverview();
});

async function refreshAll() {
  await loadOverview();
  showToast('Dashboard refreshed', 'info');
}

/* ──────────────────────────────────────────────────
   System Overview
   ────────────────────────────────────────────────── */
async function loadOverview() {
  try {
    const stats = await apiFetch('/admin/stats');
    if (stats) {
      setEl('stat-restaurants', stats.totalRestaurants ?? '—');
      setEl('stat-ngos', stats.totalNgos ?? '—');
      setEl('stat-listings', stats.availableFoodListings ?? '—');
      setEl('stat-donations', stats.confirmedDonations ?? '—');
      setEl('stat-food-saved', (stats.totalFoodSaved ?? 0).toFixed(1) + ' kg');
      setEl('stat-co2', (stats.co2SavedKg ?? 0).toFixed(1) + ' kg');
    }
  } catch {
    // Stats might not load in demo
    setEl('stat-restaurants', 'N/A');
    setEl('stat-ngos', 'N/A');
    setEl('stat-listings', 'N/A');
    setEl('stat-donations', 'N/A');
    setEl('stat-food-saved', '0.0 kg');
    setEl('stat-co2', '0.0 kg');
  }

  // Load recent users
  try {
    const users = await apiFetch('/admin/users') || [];
    allUsers = users;
    const el = document.getElementById('recent-users');
    if (el) el.innerHTML = users.slice(0, 5).map(u => `
      <div class="quick-listing-item">
        <div class="sidebar-avatar" style="width:36px;height:36px;font-size:0.8rem;flex-shrink:0;">${(u.organizationName || u.email)?.[0]?.toUpperCase() || '?'}</div>
        <div class="qli-info">
          <div class="qli-name">${u.organizationName || u.email}</div>
          <div class="qli-meta">${u.email} · ${roleBadge(u.role)}</div>
        </div>
      </div>
    `).join('') || '<div class="empty-state">No users yet</div>';
    setEl('users-count', users.length);
  } catch {}

  // Load recent listings
  try {
    const listings = await apiFetch('/admin/food-listings') || [];
    allListings = listings;
    const el = document.getElementById('recent-listings');
    if (el) el.innerHTML = listings.slice(0, 5).map(l => `
      <div class="quick-listing-item">
        <span class="qli-icon">${foodEmoji(l.foodType)}</span>
        <div class="qli-info">
          <div class="qli-name">${l.foodType} · ${l.quantity} ${l.quantityUnit}</div>
          <div class="qli-meta">${l.restaurant?.organizationName || ''} · ${statusBadge(l.status)}</div>
        </div>
      </div>
    `).join('') || '<div class="empty-state">No listings yet</div>';
    setEl('listings-count', listings.length);
  } catch {}

  // Load tasks count
  try {
    const tasks = await apiFetch('/admin/donation-tasks') || [];
    allTasks = tasks;
    setEl('donations-count', tasks.length);
  } catch {}
}

/* ──────────────────────────────────────────────────
   Users Table
   ────────────────────────────────────────────────── */
async function loadUsers() {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  try {
    if (!allUsers.length) allUsers = await apiFetch('/admin/users') || [];
    renderUsersTable(allUsers);
  } catch {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load users</div></td></tr>`;
  }
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No users found</div></td></tr>`; return;
  }
  tbody.innerHTML = users.map((u, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${u.organizationName || '—'}</td>
      <td>${u.email}</td>
      <td>${roleBadge(u.role)}</td>
      <td>${u.phoneNumber || '—'}</td>
      <td style="max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.address || '—'}</td>
      <td>${formatDateShort(u.createdAt)}</td>
    </tr>
  `).join('');
}
function filterUsers() {
  const role = document.getElementById('user-role-filter')?.value || '';
  const q    = (document.getElementById('user-search')?.value || '').toLowerCase();
  const filtered = allUsers.filter(u =>
    (!role || u.role === role) &&
    (!q || u.email.toLowerCase().includes(q) || (u.organizationName || '').toLowerCase().includes(q))
  );
  renderUsersTable(filtered);
}
function searchUsers() { filterUsers(); }

/* ──────────────────────────────────────────────────
   Food Listings Table
   ────────────────────────────────────────────────── */
async function loadFoodListings() {
  const tbody = document.getElementById('listings-tbody');
  if (!tbody) return;
  try {
    if (!allListings.length) allListings = await apiFetch('/admin/food-listings') || [];
    renderListingsTable(allListings);
  } catch {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load listings</div></td></tr>`;
  }
}

function renderListingsTable(listings) {
  const tbody = document.getElementById('listings-tbody');
  if (!tbody) return;
  if (!listings.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No listings found</div></td></tr>`; return;
  }
  tbody.innerHTML = listings.map((l, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${foodEmoji(l.foodType)} ${l.foodType}</td>
      <td>${l.restaurant?.organizationName || '—'}</td>
      <td>${l.quantity} ${l.quantityUnit}</td>
      <td>${statusBadge(l.status)}</td>
      <td>${formatDate(l.pickupDeadline)}</td>
      <td>${formatDateShort(l.createdAt)}</td>
    </tr>
  `).join('');
}

function filterAdminListings() {
  const status = document.getElementById('listing-status-filter')?.value || '';
  const filtered = status ? allListings.filter(l => l.status === status) : allListings;
  renderListingsTable(filtered);
}

/* ──────────────────────────────────────────────────
   Donation Tasks Table
   ────────────────────────────────────────────────── */
async function loadDonationTasks() {
  const tbody = document.getElementById('donations-tbody');
  if (!tbody) return;
  try {
    if (!allTasks.length) allTasks = await apiFetch('/admin/donation-tasks') || [];
    renderTasksTable(allTasks);
  } catch {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load tasks</div></td></tr>`;
  }
}

function renderTasksTable(tasks) {
  const tbody = document.getElementById('donations-tbody');
  if (!tbody) return;
  if (!tasks.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No donation tasks found</div></td></tr>`; return;
  }
  tbody.innerHTML = tasks.map((t, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${foodEmoji(t.listing?.foodType)} ${t.listing?.foodType || '—'}</td>
      <td>${t.listing?.restaurant?.organizationName || '—'}</td>
      <td>${t.ngo?.organizationName || '—'}</td>
      <td>${statusBadge(t.status)}</td>
      <td>${t.pickupEta ? formatDate(t.pickupEta) : '—'}</td>
      <td>${formatDateShort(t.createdAt)}</td>
    </tr>
  `).join('');
}

function filterAdminTasks() {
  const status = document.getElementById('task-status-filter')?.value || '';
  const filtered = status ? allTasks.filter(t => t.status === status) : allTasks;
  renderTasksTable(filtered);
}

/* ──────────────────────────────────────────────────
   Section-specific data loading
   ────────────────────────────────────────────────── */
document.getElementById('nav-users')?.addEventListener('click', () => setTimeout(loadUsers, 50));
document.getElementById('nav-listings')?.addEventListener('click', () => setTimeout(loadFoodListings, 50));
document.getElementById('nav-donations')?.addEventListener('click', () => setTimeout(loadDonationTasks, 50));

/* ──────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────── */
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) { if (typeof val === 'string' && val.includes('<')) el.innerHTML = val; else el.textContent = val; }
}
