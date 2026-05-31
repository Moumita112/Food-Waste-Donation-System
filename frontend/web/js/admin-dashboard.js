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
  loadNotifications();
});

async function refreshAll() {
  // Reset cached data so it re-fetches
  allUsers    = [];
  allListings = [];
  allTasks    = [];
  await loadOverview();
  showToast('Dashboard refreshed ✅', 'success');
}

/* ──────────────────────────────────────────────────
   System Overview
   ────────────────────────────────────────────────── */
async function loadOverview() {
  // Load stats
  try {
    const stats = await apiFetch('/admin/stats');
    if (stats) {
      setEl('stat-restaurants', stats.totalRestaurants ?? '—');
      setEl('stat-ngos',        stats.totalNgos ?? '—');
      setEl('stat-pending-ngos',stats.pendingNgoApprovals ?? '0');
      setEl('stat-listings',    stats.availableFoodListings ?? '—');
      setEl('stat-donations',   stats.confirmedDonations ?? '—');
      setEl('stat-food-saved',  Number(stats.totalFoodSaved ?? 0).toFixed(1) + ' kg');
      setEl('stat-co2',         Number(stats.co2SavedKg ?? 0).toFixed(1) + ' kg');

      // Update sidebar badge
      const pendingCount = stats.pendingNgoApprovals ?? 0;
      setEl('ngo-approvals-count', pendingCount);
      const badge = document.getElementById('ngo-approvals-count');
      if (badge) {
        badge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
      }
    }
  } catch {
    setEl('stat-restaurants', '—');
    setEl('stat-ngos',        '—');
    setEl('stat-pending-ngos', '0');
    setEl('stat-listings',    '—');
    setEl('stat-donations',   '—');
    setEl('stat-food-saved',  '0.0 kg');
    setEl('stat-co2',         '0.0 kg');
  }

  // Load recent users
  try {
    const users = await apiFetch('/admin/users') || [];
    allUsers = users;
    setEl('users-count', users.length);
    const el = document.getElementById('recent-users');
    if (el) {
      el.innerHTML = users.slice(0, 5).map(u => `
        <div class="quick-listing-item">
          <div class="sidebar-avatar" style="width:36px;height:36px;font-size:0.8rem;flex-shrink:0;">
            ${(u.organizationName || u.email || '?')[0].toUpperCase()}
          </div>
          <div class="qli-info">
            <div class="qli-name">${escapeHtml(u.organizationName || u.email)}</div>
            <div class="qli-meta">${escapeHtml(u.email)} · ${roleBadge(u.role)}</div>
          </div>
        </div>
      `).join('') || '<div class="empty-state" style="padding:1.5rem;">No users yet</div>';
    }
  } catch {
    setEl('users-count', '—');
  }

  // Load recent listings
  try {
    const listings = await apiFetch('/admin/food-listings') || [];
    allListings = listings;
    setEl('listings-count', listings.length);
    const el = document.getElementById('recent-listings');
    if (el) {
      el.innerHTML = listings.slice(0, 5).map(l => `
        <div class="quick-listing-item">
          <span class="qli-icon">${foodEmoji(l.foodType)}</span>
          <div class="qli-info">
            <div class="qli-name">${escapeHtml(l.foodType)} · ${l.quantity} ${l.quantityUnit}</div>
            <div class="qli-meta">${escapeHtml(l.restaurant?.organizationName || '')} · ${statusBadge(l.status)}</div>
          </div>
        </div>
      `).join('') || '<div class="empty-state" style="padding:1.5rem;">No listings yet</div>';
    }
  } catch {
    setEl('listings-count', '—');
  }

  // Load tasks count
  try {
    const tasks = await apiFetch('/admin/donation-tasks') || [];
    allTasks = tasks;
    setEl('donations-count', tasks.length);
  } catch {
    setEl('donations-count', '—');
  }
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
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load users. Is the backend running?</div></td></tr>`;
  }
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No users found</div></td></tr>`;
    return;
  }
  tbody.innerHTML = users.map((u, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${escapeHtml(u.organizationName || '—')}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${roleBadge(u.role)}</td>
      <td>${escapeHtml(u.phoneNumber || '—')}</td>
      <td style="max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(u.address || '')}">
        ${escapeHtml(u.address || '—')}
      </td>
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
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load listings. Is the backend running?</div></td></tr>`;
  }
}

function renderListingsTable(listings) {
  const tbody = document.getElementById('listings-tbody');
  if (!tbody) return;
  if (!listings.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No listings found</div></td></tr>`;
    return;
  }
  tbody.innerHTML = listings.map((l, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${foodEmoji(l.foodType)} ${escapeHtml(l.foodType)}</td>
      <td>${escapeHtml(l.restaurant?.organizationName || '—')}</td>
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
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load tasks. Is the backend running?</div></td></tr>`;
  }
}

function renderTasksTable(tasks) {
  const tbody = document.getElementById('donations-tbody');
  if (!tbody) return;
  if (!tasks.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No donation tasks found</div></td></tr>`;
    return;
  }
  tbody.innerHTML = tasks.map((t, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${foodEmoji(t.listing?.foodType)} ${escapeHtml(t.listing?.foodType || '—')}</td>
      <td>${escapeHtml(t.listing?.restaurant?.organizationName || '—')}</td>
      <td>${escapeHtml(t.ngo?.organizationName || '—')}</td>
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
   Notifications
   ────────────────────────────────────────────────── */
async function loadNotifications() {
  try {
    const data = await apiFetch('/notifications') || [];
    const container = document.getElementById('notifications-list');
    if (container) renderNotifications(container, data);
  } catch { /* silent */ }
}

/* ──────────────────────────────────────────────────
   NGO Approvals Table & Actions
   ────────────────────────────────────────────────── */
let pendingNgos = [];

async function loadPendingNgos() {
  const tbody = document.getElementById('ngo-approvals-tbody');
  if (!tbody) return;
  try {
    const data = await apiFetch('/admin/ngo/pending') || [];
    pendingNgos = data;
    
    // Update badge/stats dynamically
    const count = data.length;
    setEl('ngo-approvals-count', count);
    const badge = document.getElementById('ngo-approvals-count');
    if (badge) {
      badge.style.display = count > 0 ? 'inline-block' : 'none';
    }
    setEl('stat-pending-ngos', count);

    renderPendingNgosTable(data);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Failed to load pending NGOs.</div></td></tr>`;
  }
}

function renderPendingNgosTable(ngos) {
  const tbody = document.getElementById('ngo-approvals-tbody');
  if (!tbody) return;
  if (!ngos.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">No pending NGO registrations 🎉</div></td></tr>`;
    return;
  }
  tbody.innerHTML = ngos.map((n, i) => `
    <tr>
      <td class="td-main">${i + 1}</td>
      <td class="td-main">${escapeHtml(n.organizationName || '—')}</td>
      <td>${escapeHtml(n.email)}</td>
      <td>${escapeHtml(n.phoneNumber || '—')}</td>
      <td style="max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(n.address || '')}">
        ${escapeHtml(n.address || '—')}
      </td>
      <td>${formatDateShort(n.createdAt)}</td>
      <td>
        <div class="flex gap-sm">
          <button class="btn btn-primary btn-sm" onclick="handleApproveNgo(${n.id})">Approve ✅</button>
          <button class="btn btn-outline btn-sm btn-danger" onclick="handleRejectNgo(${n.id})" style="border-color:#ef4444;color:#ef4444;">Reject ❌</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function handleApproveNgo(id) {
  if (!confirm('Are you sure you want to approve this NGO registration?')) return;
  try {
    const res = await apiFetch(`/admin/ngo/${id}/approve`, { method: 'POST' });
    showToast(res.message || 'NGO approved successfully! 🎉', 'success');
    await refreshAll();
    await loadPendingNgos();
  } catch (err) {
    showToast(err.message || 'Failed to approve NGO.', 'error');
  }
}

async function handleRejectNgo(id) {
  if (!confirm('Are you sure you want to REJECT and permanently delete this NGO registration?')) return;
  try {
    const res = await apiFetch(`/admin/ngo/${id}/reject`, { method: 'DELETE' });
    showToast(res.message || 'NGO registration rejected.', 'success');
    await refreshAll();
    await loadPendingNgos();
  } catch (err) {
    showToast(err.message || 'Failed to reject NGO.', 'error');
  }
}

/* ──────────────────────────────────────────────────
   Section-specific data loading
   ────────────────────────────────────────────────── */
document.getElementById('nav-users')?.addEventListener('click',         () => setTimeout(loadUsers, 50));
document.getElementById('nav-ngo-approvals')?.addEventListener('click', () => setTimeout(loadPendingNgos, 50));
document.getElementById('nav-listings')?.addEventListener('click',      () => setTimeout(loadFoodListings, 50));
document.getElementById('nav-donations')?.addEventListener('click',     () => setTimeout(loadDonationTasks, 50));
document.getElementById('nav-notifs')?.addEventListener('click',        () => setTimeout(loadNotifications, 50));

/* ──────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────── */
function setEl(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof val === 'string' && val.includes('<')) el.innerHTML = val;
  else el.textContent = val;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
